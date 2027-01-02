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
import { dayOffReason, findHolidays } from '../src/utils/holidays.js';
import { hashPassword } from '../src/utils/password.js';

const PASSWORD = 'Permanent2';

describe('required hours with a database', needsDatabase, () => {
  let app;
  let passwordHash;
  let admin;
  let employee;
  let path;

  before(async () => {
    await connectTestDatabase('required-hours');
    passwordHash = await hashPassword(PASSWORD);
  });
  beforeEach(async () => {
    await clearTestDatabase();
    app = createApp();
    admin = await login(await createUser('admin@example.com', { role: ROLES.ADMIN }));
    employee = await createUser('nimal@example.com', { employeeId: 'EMP-0001' });
    path = `/api/employees/${employee.id}/required-hours`;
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

  function addSession(checkInAt, checkOutAt) {
    return AttendanceSession.create({
      employee: employee._id,
      workDate: toWorkDate(checkInAt),
      checkInAt,
      ...(checkOutAt && { checkOutAt, status: 'closed' }),
    });
  }
  // The result of tests about today depends on the day they run.
  const isDayOff = async (date) => dayOffReason(date, await findHolidays(date)) !== null;

  // Times are in Colombo, such as '2026-11-10T09:00'.
  const colombo = (time) => new Date(`${time}:00+05:30`);

  const set = (hoursPerDay, fromDate) => admin.put(path).send({ hoursPerDay, fromDate });
  const report = async (month) =>
    (await admin.get('/api/reports/attendance').query({ employeeId: employee.id, month })).body;

  test('overtime and missing time are compared with 8 hours by default', async () => {
    await addSession(colombo('2026-11-10T08:00'), colombo('2026-11-10T12:00'));
    await addSession(colombo('2026-11-10T13:00'), colombo('2026-11-10T18:30')); // 9h 30m
    await addSession(colombo('2026-11-11T09:00'), colombo('2026-11-11T16:00')); // 7h
    await addSession(colombo('2026-11-12T09:00'), colombo('2026-11-12T17:00')); // 8h
    await addSession(colombo('2026-11-13T09:00')); // still open: not compared

    const body = await report('2026-11');
    assert.deepEqual(
      body.days.map((day) => [day.date, day.requiredMinutes, day.balanceMinutes]),
      [
        ['2026-11-13', 480, null],
        ['2026-11-12', 480, 0],
        ['2026-11-11', 480, -60],
        ['2026-11-10', 480, 90],
      ],
    );
    assert.equal(body.overtimeMinutes, 90);
    assert.equal(body.missingMinutes, 60);
  });

  test('missing time today is not counted before the day is over', async () => {
    const now = new Date();
    await addSession(new Date(now - 60_000), now);
    const body = await report(toWorkDate(new Date(now - 60_000)).slice(0, 7));
    const day = body.days.find(({ date }) => date === toWorkDate(now));
    // Only absent when this runs in the first minute after midnight.
    if (day) assert.equal(day.balanceMinutes, (await isDayOff(day.date)) ? 1 : null);
  });

  test('overtime today is counted after check-out', async () => {
    const now = new Date();
    const start = new Date(now - 3 * 60_000);
    const date = toWorkDate(start);
    employee.requiredHours = [{ fromDate: '2026-01-01', minutesPerDay: 1 }];
    await employee.save();

    const session = await addSession(start); // still open: not compared
    assert.equal((await report(date.slice(0, 7))).overtimeMinutes, 0);

    await session.set({ checkOutAt: now, status: 'closed' }).save();
    const body = await report(date.slice(0, 7));
    const overtime = (await isDayOff(date)) ? 3 : 2;
    assert.equal(body.days.find((day) => day.date === date).balanceMinutes, overtime);
    assert.equal(body.overtimeMinutes, overtime);
    assert.equal(body.missingMinutes, 0);
  });

  test('a change applies from its date and leaves earlier days alone', async () => {
    await addSession(colombo('2026-11-10T09:00'), colombo('2026-11-10T17:00'));
    await addSession(colombo('2026-11-11T09:00'), colombo('2026-11-11T17:00'));
    const res = await set(7.5, '2026-11-11');
    assert.equal(res.status, 200);
    assert.equal(res.body.requiredHours.minutesPerDay, 450);

    const { days } = await report('2026-11');
    assert.deepEqual(
      days.map((day) => [day.requiredMinutes, day.balanceMinutes]),
      [
        [450, 30],
        [480, 0],
      ],
    );
  });

  test('a new change replaces later ones, and a future one waits', async () => {
    await set(6, '2026-01-01');
    await set(7, '2026-02-01');
    await set(5, '2026-02-01'); // the same day again
    await set(4, '2099-01-01');
    const { requiredHours } = (await admin.get(`/api/employees/${employee.id}`)).body;
    assert.equal(requiredHours.minutesPerDay, 300);
    assert.deepEqual(requiredHours.changes, [
      { fromDate: '2026-01-01', minutesPerDay: 360 },
      { fromDate: '2026-02-01', minutesPerDay: 300 },
      { fromDate: '2099-01-01', minutesPerDay: 240 },
    ]);

    const replaced = await set(8, '2026-01-15');
    assert.deepEqual(
      replaced.body.requiredHours.changes.map(({ fromDate }) => fromDate),
      ['2026-01-01', '2026-01-15'],
    );
  });

  test('invalid hours and dates are refused', async () => {
    for (const hours of [0, -1, 24.25, 7.1, '8', null]) {
      const res = await set(hours, '2026-01-01');
      assert.equal(res.status, 400);
      assert.ok(res.body.error.details.hoursPerDay);
    }
    for (const date of ['', '2026-02-30', '1999-01-01', undefined]) {
      const res = await set(8, date);
      assert.equal(res.status, 400);
      assert.ok(res.body.error.details.fromDate);
    }
    assert.equal((await User.findById(employee.id)).requiredHours.length, 0);
  });

  test('employees see their required hours but cannot change them', async () => {
    await set(6, '2026-01-01');
    const agent = await login(employee);
    const today = await agent.get('/api/attendance/today');
    const expected = (await isDayOff(today.body.date)) ? 0 : 360;
    assert.equal(today.body.requiredMinutes, expected);
    const res = await agent.put(path).send({ hoursPerDay: 1, fromDate: '2026-01-01' });
    assert.equal(res.status, 403);
  });

  test('hours can be set for all employees at once', async () => {
    const all = '/api/employees/required-hours';
    const inactive = await createUser('kamala@example.com', {
      employeeId: 'EMP-0002',
      isActive: false,
    });
    await set(6, '2026-01-01');
    await set(4, '2099-01-01');
    const { today, ...before } = (await admin.get(all)).body;
    assert.equal(today, toWorkDate(new Date()));
    assert.deepEqual(before, {
      employees: 2,
      groups: [
        { minutesPerDay: 480, employees: 1 },
        { minutesPerDay: 360, employees: 1 },
      ],
    });

    const res = await admin.put(all).send({ hoursPerDay: 7.5, fromDate: '2026-02-01' });
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { employees: 2 }); // not the administrator

    const changes = async (id) =>
      (await User.findById(id)).requiredHours.map((entry) => [
        entry.fromDate,
        entry.minutesPerDay,
      ]);
    // Earlier hours are kept and the change planned for later is replaced.
    assert.deepEqual(await changes(employee.id), [
      ['2026-01-01', 360],
      ['2026-02-01', 450],
    ]);
    assert.deepEqual(await changes(inactive.id), [['2026-02-01', 450]]);
    assert.equal(await User.countDocuments({ 'requiredHours.0': { $exists: true } }), 2);

    const bad = await admin.put(all).send({ hoursPerDay: 0, fromDate: '2026-02-01' });
    assert.ok(bad.body.error.details.hoursPerDay);

    const agent = await login(employee);
    assert.equal((await agent.get(all)).status, 403);
    const refused = await agent.put(all).send({ hoursPerDay: 1, fromDate: '2026-01-01' });
    assert.equal(refused.status, 403);
  });

  test('only employees have required hours', async () => {
    const other = await createUser('boss@example.com', { role: ROLES.ADMIN });
    const res = await admin
      .put(`/api/employees/${other.id}/required-hours`)
      .send({ hoursPerDay: 8, fromDate: '2026-01-01' });
    assert.equal(res.status, 404);
  });
});
