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
const REPORT = '/api/reports/attendance';

test('the report needs a login', async () => {
  assert.equal((await request(createApp()).get(REPORT)).status, 401);
});

describe('reports with a database', needsDatabase, () => {
  let app;
  let passwordHash;
  let adminUser;
  let admin;
  let employee;

  before(async () => {
    await connectTestDatabase('reports');
    passwordHash = await hashPassword(PASSWORD);
  });
  beforeEach(async () => {
    await clearTestDatabase();
    app = createApp();
    adminUser = await createUser('admin@example.com', { role: ROLES.ADMIN });
    employee = await createUser('nimal@example.com', { employeeId: 'EMP-0001' });
    admin = await login(adminUser);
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

  // Times are in Colombo, such as '2026-11-10T09:00'.
  function addSession(checkIn, checkOut, owner = employee) {
    const checkInAt = new Date(`${checkIn}+05:30`);
    return AttendanceSession.create({
      employee: owner._id,
      workDate: toWorkDate(checkInAt),
      checkInAt,
      ...(checkOut && { checkOutAt: new Date(`${checkOut}+05:30`), status: 'closed' }),
    });
  }

  const report = (query, agent = admin) => agent.get(REPORT).query(query);
  const totals = ({ body }) => [
    body.workedMinutes,
    body.days.map((day) => [day.date, day.workedMinutes]),
  ];

  test('daily and monthly totals are correct', async () => {
    await addSession('2026-11-10T09:00:00', '2026-11-10T13:00:00');
    await addSession('2026-11-10T14:00:00', '2026-11-10T17:15:00');
    await addSession('2026-11-11T09:00:00', '2026-11-11T09:30:59'); // whole minutes only
    await addSession('2026-11-12T09:00:00'); // still open: listed, but adds nothing

    const res = await report({ employeeId: employee.id, month: '2026-11' });
    assert.equal(res.status, 200);
    assert.equal(res.body.employee.employeeId, 'EMP-0001');
    assert.equal(res.body.value, '2026-11');
    assert.deepEqual(totals(res), [
      465,
      [
        ['2026-11-12', 0],
        ['2026-11-11', 30],
        ['2026-11-10', 435],
      ],
    ]);
  });

  test('sessions around midnight count towards the day and month they started', async () => {
    await addSession('2026-10-31T23:00:00', '2026-11-01T01:00:00'); // October
    await addSession('2026-11-01T01:30:00', '2026-11-01T02:00:00'); // 31 October in UTC
    await addSession('2026-11-30T23:30:00', '2026-12-01T00:30:00'); // November
    await addSession('2026-12-31T22:00:00', '2027-01-01T06:00:00'); // December
    const id = employee.id;

    assert.deepEqual(totals(await report({ employeeId: id, month: '2026-10' })), [
      120,
      [['2026-10-31', 120]],
    ]);
    assert.deepEqual(totals(await report({ employeeId: id, month: '2026-11' })), [
      90,
      [
        ['2026-11-30', 60],
        ['2026-11-01', 30],
      ],
    ]);
    assert.deepEqual(totals(await report({ employeeId: id, month: '2026-12' })), [
      480,
      [['2026-12-31', 480]],
    ]);
    assert.deepEqual(totals(await report({ employeeId: id, month: '2027-01' })), [0, []]);
  });

  test('the report covers one employee and matches their own history', async () => {
    const other = await createUser('other@example.com', { employeeId: 'EMP-0002' });
    await addSession('2026-11-10T09:00:00', '2026-11-10T10:00:00');
    await addSession('2026-11-10T09:00:00', '2026-11-10T17:00:00', other);

    const res = await report({ employeeId: employee.id, month: '2026-11' });
    assert.equal(res.body.workedMinutes, 60);

    const own = await (await login(employee))
      .get('/api/attendance/history')
      .query({ month: '2026-11' });
    const { employee: _, ...attendance } = res.body;
    assert.deepEqual(attendance, own.body);
  });

  test('a deactivated employee can still be reported on', async () => {
    await addSession('2026-11-10T09:00:00', '2026-11-10T10:00:00');
    await User.updateOne({ _id: employee._id }, { isActive: false });
    const res = await report({ employeeId: employee.id, month: '2026-11' });
    assert.equal(res.body.workedMinutes, 60);
  });

  test('the month defaults to the current one and bad input is refused', async () => {
    const current = await report({ employeeId: employee.id });
    assert.equal(current.body.value, toWorkDate(new Date()).slice(0, 7));

    assert.ok((await report({ month: '2026-11' })).body.error.details.employeeId);
    for (const month of ['', '2026-13', 'nonsense']) {
      const res = await report({ employeeId: employee.id, month });
      assert.equal(res.status, 400);
      assert.ok(res.body.error.details.month);
    }
    for (const employeeId of ['nonsense', 'a'.repeat(24), adminUser.id]) {
      assert.equal((await report({ employeeId })).status, 404);
    }
  });

  test('employees cannot open the report, even their own', async () => {
    const res = await report({ employeeId: employee.id }, await login(employee));
    assert.equal(res.status, 403);
  });
});
