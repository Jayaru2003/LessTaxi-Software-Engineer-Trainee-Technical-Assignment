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
import { toWorkDate } from '../src/utils/dates.js';
import { hashPassword } from '../src/utils/password.js';

const PASSWORD = 'Permanent2';
const ROUTES = [
  ['post', '/api/attendance/check-in'],
  ['post', '/api/attendance/check-out'],
  ['get', '/api/attendance/today'],
  ['get', '/api/attendance/history'],
];

test('attendance routes need a login', async () => {
  const app = createApp();
  for (const [method, path] of ROUTES) {
    assert.equal((await request(app)[method](path)).status, 401);
  }
});

test('the work date changes at midnight in the business timezone', () => {
  // Midnight in Colombo (UTC+5:30) is 18:30 UTC.
  assert.equal(toWorkDate(new Date('2026-12-31T18:29:59Z')), '2026-12-31');
  assert.equal(toWorkDate(new Date('2026-12-31T18:30:00Z')), '2027-01-01');
});

describe('attendance with a database', needsDatabase, () => {
  let app;
  let passwordHash;
  let user;
  let employee;

  before(async () => {
    await connectTestDatabase('attendance');
    passwordHash = await hashPassword(PASSWORD);
  });
  beforeEach(async () => {
    await clearTestDatabase();
    app = createApp();
    ({ user, agent: employee } = await createUser('nimal@example.com'));
  });
  after(async () => {
    await clearTestDatabase();
    await disconnectDatabase();
  });

  async function createUser(email, fields = {}) {
    const created = await User.create({
      fullName: 'Test User',
      email,
      role: ROLES.EMPLOYEE,
      passwordHash,
      ...fields,
    });
    const agent = request.agent(app);
    const res = await agent.post('/api/auth/login').send({ email, password: PASSWORD });
    assert.equal(res.status, 200);
    return { user: created, agent };
  }

  function addSession(checkIn, checkOut, owner = user) {
    const checkInAt = new Date(checkIn);
    return AttendanceSession.create({
      employee: owner._id,
      workDate: toWorkDate(checkInAt),
      checkInAt,
      ...(checkOut && { checkOutAt: new Date(checkOut), status: 'closed' }),
    });
  }

  const checkIn = (agent = employee) => agent.post('/api/attendance/check-in');
  const checkOut = (agent = employee) => agent.post('/api/attendance/check-out');
  const today = async (agent = employee) => (await agent.get('/api/attendance/today')).body;
  const history = (month, agent = employee) =>
    agent.get('/api/attendance/history').query({ month });

  test('an employee can work several sessions in one day', async () => {
    for (let i = 0; i < 2; i += 1) {
      const started = await checkIn();
      assert.equal(started.status, 201);
      assert.equal(started.body.session.status, 'open');
      assert.equal(started.body.session.checkOutAt, null);
      assert.equal((await today()).openSession.id, started.body.session.id);

      const ended = await checkOut();
      assert.equal(ended.status, 200);
      assert.equal(ended.body.session.id, started.body.session.id);
      assert.equal(ended.body.session.status, 'closed');
      assert.ok(ended.body.session.checkOutAt);
    }

    const { sessions, openSession } = await today();
    assert.equal(sessions.length, 2);
    assert.equal(openSession, null);
  });

  test('checking in twice or out without checking in is refused', async () => {
    const early = await checkOut();
    assert.equal(early.status, 409);
    assert.equal(early.body.error.code, 'NOT_CHECKED_IN');

    await checkIn();
    const second = await checkIn();
    assert.equal(second.status, 409);
    assert.equal(second.body.error.code, 'ALREADY_CHECKED_IN');

    await checkOut();
    assert.equal((await checkOut()).status, 409);
    assert.equal(await AttendanceSession.countDocuments(), 1);
  });

  test('simultaneous clicks count once', async () => {
    const statuses = async (action) =>
      (await Promise.all([1, 2, 3].map(() => action()))).map((res) => res.status).sort();
    assert.deepEqual(await statuses(checkIn), [201, 409, 409]);
    assert.deepEqual(await statuses(checkOut), [200, 409, 409]);
  });

  test('the server ignores times and employees sent by the browser', async () => {
    const { user: other } = await createUser('other@example.com');
    const startedAt = Date.now();
    const res = await checkIn().send({
      employee: other.id,
      checkInAt: '2020-01-01T00:00:00Z',
      workDate: '2020-01-01',
    });
    assert.equal(res.status, 201);
    assert.ok(Date.parse(res.body.session.checkInAt) >= startedAt);

    const [session] = await AttendanceSession.find();
    assert.equal(String(session.employee), user.id);
    assert.equal(session.workDate, toWorkDate(session.checkInAt));
  });

  test('employees only see and change their own sessions', async () => {
    const { user: other, agent } = await createUser('other@example.com');
    await addSession('2026-11-10T04:00:00Z', '2026-11-10T05:00:00Z');
    await checkIn();

    assert.equal((await checkOut(agent)).status, 409);
    assert.deepEqual((await today(agent)).sessions, []);
    const res = await agent
      .get('/api/attendance/history')
      .query({ month: '2026-11', employee: user.id, employeeId: user.id });
    assert.deepEqual(res.body.days, []);
    assert.equal((await checkIn(agent)).status, 201);
    assert.equal(await AttendanceSession.countDocuments({ employee: other._id }), 1);
  });

  test('a session left open since an earlier day can still be checked out', async () => {
    const open = await addSession(Date.now() - 25 * 60 * 60 * 1000);
    const before = await today();
    assert.deepEqual(before.sessions, []);
    assert.equal(before.openSession.id, open.id);
    assert.equal((await checkIn()).status, 409);

    const res = await checkOut();
    assert.equal(res.status, 200);
    assert.equal(res.body.session.workDate, open.workDate);
    assert.equal(res.body.session.workedMinutes, 25 * 60);
  });

  test('history groups a month by day and adds up the hours', async () => {
    await addSession('2026-11-10T03:30:00Z', '2026-11-10T07:30:59Z'); // 4h
    await addSession('2026-11-10T08:30:00Z', '2026-11-10T11:45:00Z'); // 3h 15m
    // Checks in at 23:00 on 30 November and out at 01:00 on 1 December, Colombo time.
    await addSession('2026-11-30T17:30:00Z', '2026-11-30T19:30:00Z');
    // Checks in at 00:30 on 1 December, Colombo time.
    await addSession('2026-11-30T19:00:00Z', '2026-11-30T20:00:00Z');

    const november = (await history('2026-11')).body;
    assert.equal(november.workedMinutes, 9 * 60 + 15);
    assert.deepEqual(
      november.days.map((day) => [day.date, day.workedMinutes, day.sessions.length]),
      [
        ['2026-11-30', 120, 1],
        ['2026-11-10', 435, 2],
      ],
    );
    const december = (await history('2026-12')).body;
    assert.deepEqual(december.days.map((day) => day.date), ['2026-12-01']);
  });

  test('history defaults to this month and refuses a malformed one', async () => {
    const res = await employee.get('/api/attendance/history');
    assert.equal(res.status, 200);
    assert.equal(res.body.value, toWorkDate(new Date()).slice(0, 7));

    for (const month of ['', '2026-13', '2026-1', 'nonsense', '2026-11-10']) {
      assert.equal((await history(month)).status, 400);
    }
    assert.equal((await history(['2026-11', '2026-12'])).status, 400);
  });

  test('history can show a single day or a whole year', async () => {
    await addSession('2025-12-31T18:00:00Z', '2025-12-31T19:00:00Z'); // 23:30 in Colombo
    await addSession('2025-12-31T19:00:00Z', '2025-12-31T21:00:00Z'); // 00:30 on 1 January
    await addSession('2026-11-10T04:00:00Z', '2026-11-10T07:00:00Z');
    await addSession('2026-11-11T04:00:00Z', '2026-11-11T08:00:00Z');
    const show = async (query) =>
      (await employee.get('/api/attendance/history').query(query)).body;

    const day = await show({ day: '2026-11-10' });
    assert.deepEqual([day.period, day.value, day.workedMinutes], ['day', '2026-11-10', 180]);
    assert.deepEqual(day.days.map(({ date }) => date), ['2026-11-10']);

    const year = await show({ year: '2026' });
    assert.deepEqual([year.period, year.value, year.workedMinutes], ['year', '2026', 540]);
    assert.deepEqual(
      year.days.map(({ date }) => date),
      ['2026-11-11', '2026-11-10', '2026-01-01'],
    );
    assert.equal((await show({ year: '2025' })).workedMinutes, 60);
  });

  test('history refuses malformed days and years, and more than one period', async () => {
    const invalid = [
      { day: '' },
      { day: '2026-11' },
      { day: '2026-02-30' },
      { day: '2026-13-01' },
      { year: '26' },
      { year: '2026-11' },
      { year: ['2025', '2026'] },
      { month: '2026-11', year: '2026' },
    ];
    for (const query of invalid) {
      const res = await employee.get('/api/attendance/history').query(query);
      assert.equal(res.status, 400, JSON.stringify(query));
    }
  });

  test('administrators and temporary passwords are refused', async () => {
    const { agent: admin } = await createUser('admin@example.com', { role: ROLES.ADMIN });
    const { agent: fresh } = await createUser('new@example.com', { mustChangePassword: true });
    for (const [method, path] of ROUTES) {
      assert.equal((await admin[method](path)).body.error.code, 'FORBIDDEN');
      assert.equal((await fresh[method](path)).body.error.code, 'PASSWORD_CHANGE_REQUIRED');
    }
  });
});
