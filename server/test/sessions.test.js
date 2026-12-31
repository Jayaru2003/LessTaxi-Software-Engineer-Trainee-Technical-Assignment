import {
  clearTestDatabase,
  connectTestDatabase,
  disconnectDatabase,
  needsDatabase,
} from './setup.js';
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { AttendanceSession } from '../src/models/AttendanceSession.js';
import { ROLES, User } from '../src/models/User.js';
import { fromLocalTime, toLocalTime, toWorkDate } from '../src/utils/dates.js';
import { hashPassword } from '../src/utils/password.js';

const PASSWORD = 'Permanent2';
const SESSIONS = '/api/sessions';

test('corrections need a login', async () => {
  const app = createApp();
  assert.equal((await request(app).post(SESSIONS)).status, 401);
  assert.equal((await request(app).get(`${SESSIONS}/1`)).status, 401);
  assert.equal((await request(app).patch(`${SESSIONS}/1`)).status, 401);
});

test('local times are read in the business timezone', () => {
  const time = fromLocalTime('2026-11-10T02:15');
  assert.equal(time.toISOString(), '2026-11-09T20:45:00.000Z');
  assert.equal(toLocalTime(time), '2026-11-10T02:15');
  assert.equal(fromLocalTime('2026-02-30T09:00'), null);
  assert.equal(fromLocalTime('2026-11-10T25:00'), null);
});

describe('corrections with a database', needsDatabase, () => {
  let app;
  let passwordHash;
  let admin;
  let employee;

  before(async () => {
    await connectTestDatabase('sessions');
    passwordHash = await hashPassword(PASSWORD);
  });
  beforeEach(async () => {
    await clearTestDatabase();
    app = createApp();
    admin = await login(await createUser('admin@example.com', { role: ROLES.ADMIN }));
    employee = await createUser('nimal@example.com', { employeeId: 'EMP-0001' });
  });
  after(async () => {
    await clearTestDatabase();
    await disconnectDatabase();
  });

  function createUser(email, fields = {}) {
    return User.create({
      fullName: 'Test User',
      email,
      role: ROLES.EMPLOYEE,
      passwordHash,
      ...fields,
    });
  }

  async function login(user) {
    const agent = request.agent(app);
    const res = await agent
      .post('/api/auth/login')
      .send({ email: user.email, password: PASSWORD });
    assert.equal(res.status, 200);
    return agent;
  }

  // Times are in Colombo, such as '2026-11-10T09:00:00'.
  const colombo = (time) => new Date(`${time}+05:30`);
  function createSession(checkIn, checkOut, owner = employee) {
    return AttendanceSession.create({
      employee: owner._id,
      workDate: toWorkDate(colombo(checkIn)),
      checkInAt: colombo(checkIn),
      ...(checkOut && { checkOutAt: colombo(checkOut), status: 'closed' }),
    });
  }

  const correct = (session, checkInAt, checkOutAt, reason = 'Forgot', agent = admin) =>
    agent.patch(`${SESSIONS}/${session.id}`).send({ checkInAt, checkOutAt, reason });
  const add = (checkInAt, checkOutAt, fields = {}) =>
    admin
      .post(SESSIONS)
      .send({ employeeId: employee.id, checkInAt, checkOutAt, reason: 'Forgot', ...fields });

  test('a forgotten check-out can be filled in and the original is kept', async () => {
    const session = await createSession('2026-11-10T09:00:42');
    const res = await correct(session, '2026-11-10T09:00', '2026-11-10T17:30', ' Left at 17:30 ');
    assert.equal(res.status, 200);
    assert.equal(res.body.session.status, 'closed');
    assert.equal(res.body.session.workedMinutes, 509); // the recorded 42 seconds are kept
    assert.equal(res.body.session.correctionReason, 'Left at 17:30');

    const { body } = await admin.get(`${SESSIONS}/${session.id}`);
    assert.equal(body.employee.id, employee.id);
    assert.equal(body.corrections.length, 1);
    assert.equal(body.corrections[0].correctedBy, 'Test User');
    assert.deepEqual(body.corrections[0].previous, {
      checkInAt: session.checkInAt.toISOString(),
      checkOutAt: null,
    });

    // The employee is no longer checked in, and can see that it was corrected.
    const agent = await login(employee);
    assert.equal((await agent.post('/api/attendance/check-in')).status, 201);
    const history = await agent.get('/api/attendance/history').query({ month: '2026-11' });
    assert.equal(history.body.days[0].sessions[0].correctionReason, 'Left at 17:30');
  });

  test('every correction is kept, and moving the check-in moves the day', async () => {
    const session = await createSession('2026-11-10T00:30:00', '2026-11-10T08:00:00');
    await correct(session, '2026-11-10T00:30', '2026-11-10T07:00', 'First');
    const res = await correct(session, '2026-11-09T23:30', '2026-11-10T07:00', 'Second');
    assert.equal(res.body.session.workDate, '2026-11-09');
    assert.equal(res.body.session.workedMinutes, 450);

    const { corrections } = (await admin.get(`${SESSIONS}/${session.id}`)).body;
    assert.deepEqual(
      corrections.map(({ reason, previous }) => [reason, previous.checkOutAt]),
      [
        ['First', colombo('2026-11-10T08:00:00').toISOString()],
        ['Second', colombo('2026-11-10T07:00:00').toISOString()],
      ],
    );
  });

  test('an open session can stay open, but a closed one cannot be reopened', async () => {
    const open = await createSession('2026-11-10T09:00:00');
    const res = await correct(open, '2026-11-10T08:30', '');
    assert.equal(res.status, 200);
    assert.equal(res.body.session.status, 'open');
    assert.equal(res.body.session.checkOutAt, null);

    const closed = await createSession('2026-11-09T09:00:00', '2026-11-09T10:00:00');
    const refused = await correct(closed, '2026-11-09T08:30', '');
    assert.equal(refused.status, 400);
    assert.ok(refused.body.error.details.checkOutAt);
  });

  test('impossible times are refused and change nothing', async () => {
    const session = await createSession('2026-11-10T09:00:00', '2026-11-10T17:00:00');
    const cases = [
      ['2026-11-10T09:00', '2026-11-10T09:00', 'checkOutAt'],
      ['2026-11-10T09:00', '2026-11-10T08:00', 'checkOutAt'],
      ['2026-11-10T09:00', '2026-11-12T17:00', 'checkOutAt'], // longer than a day
      ['2026-11-10T09:00', '2099-01-01T09:00', 'checkOutAt'], // future
      ['2026-02-30T09:00', '2026-11-10T17:00', 'checkInAt'],
      ['nonsense', '2026-11-10T17:00', 'checkInAt'],
    ];
    for (const [checkIn, checkOut, field] of cases) {
      const res = await correct(session, checkIn, checkOut);
      assert.equal(res.status, 400);
      assert.ok(res.body.error.details[field], `${checkIn} to ${checkOut}`);
    }
    const noReason = await correct(session, '2026-11-10T09:00', '2026-11-10T16:00', '  ');
    assert.ok(noReason.body.error.details.reason);
    const same = await correct(session, '2026-11-10T09:00', '2026-11-10T17:00');
    assert.equal(same.body.error.code, 'NOTHING_CHANGED');

    const stored = await AttendanceSession.findById(session.id);
    assert.equal(stored.corrections.length, 0);
    assert.deepEqual(stored.checkOutAt, session.checkOutAt);
  });

  test('sessions of one employee cannot overlap', async () => {
    const other = await createUser('other@example.com', { employeeId: 'EMP-0002' });
    await createSession('2026-11-10T09:00:00', '2026-11-10T17:00:00', other);
    const morning = await createSession('2026-11-10T09:00:00', '2026-11-10T12:00:00');
    await createSession('2026-11-10T13:00:00', '2026-11-10T17:00:00');
    await createSession('2026-11-12T09:00:00'); // open

    const overlap = await correct(morning, '2026-11-10T09:00', '2026-11-10T13:01');
    assert.equal(overlap.status, 409);
    assert.equal(overlap.body.error.code, 'SESSION_OVERLAP');
    assert.equal((await correct(morning, '2026-11-10T09:00', '2026-11-10T13:00')).status, 200);
    assert.equal((await add('2026-11-10T14:00', '2026-11-10T15:00')).status, 409);
    assert.equal((await add('2026-11-12T10:00', '2026-11-12T11:00')).status, 409);
    assert.equal((await add('2026-11-12T08:00', '2026-11-12T09:00')).status, 201);
  });

  test('a missing session can be added', async () => {
    const res = await add('2026-11-10T09:00', '2026-11-10T17:00', { reason: 'No internet' });
    assert.equal(res.status, 201);
    assert.equal(res.body.session.workedMinutes, 480);
    assert.equal(res.body.session.workDate, '2026-11-10');
    const { body } = await admin.get(`${SESSIONS}/${res.body.session.id}`);
    assert.equal(body.corrections[0].previous, null);

    assert.ok((await add('2026-11-11T09:00', '')).body.error.details.checkOutAt);
    const unknown = await add('2026-11-11T09:00', '2026-11-11T10:00', { employeeId: 'x' });
    assert.equal(unknown.status, 404);
  });

  test('employees cannot correct, add or open sessions here', async () => {
    const session = await createSession('2026-11-10T09:00:00', '2026-11-10T10:00:00');
    const agent = await login(employee);
    const patch = await correct(session, '2026-11-10T08:00', '2026-11-10T10:00', 'x', agent);
    assert.equal(patch.status, 403);
    assert.equal((await agent.post(SESSIONS).send({})).status, 403);
    assert.equal((await agent.get(`${SESSIONS}/${session.id}`)).status, 403);
  });

  test('unknown sessions are not found', async () => {
    for (const id of ['nonsense', 'a'.repeat(24)]) {
      assert.equal((await admin.get(`${SESSIONS}/${id}`)).status, 404);
      const res = await correct({ id }, '2026-11-10T08:00', '2026-11-10T10:00');
      assert.equal(res.status, 404);
    }
  });
});
