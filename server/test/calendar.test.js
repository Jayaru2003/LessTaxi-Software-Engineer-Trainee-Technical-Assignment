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
import { LeaveRequest } from '../src/models/LeaveRequest.js';
import { ROLES, User } from '../src/models/User.js';
import { nextDay, toWorkDate } from '../src/utils/dates.js';
import { dayOffReason } from '../src/utils/holidays.js';
import { hashPassword } from '../src/utils/password.js';
import { SRI_LANKAN_HOLIDAYS } from '../src/utils/sriLankanHolidays.js';

const PASSWORD = 'Permanent2';
const CALENDAR = '/api/calendar';
const HOLIDAYS = `${CALENDAR}/holidays`;

test('the calendar needs a login', async () => {
  const app = createApp();
  assert.equal((await request(app).get(CALENDAR)).status, 401);
  assert.equal((await request(app).post(HOLIDAYS)).status, 401);
  assert.equal((await request(app).delete(HOLIDAYS)).status, 401);
});

test('the built-in holidays are real dates in order, without repeats', () => {
  const dates = SRI_LANKAN_HOLIDAYS.map(({ date }) => date);
  for (const date of dates) {
    assert.equal(new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10), date);
  }
  assert.deepEqual(dates, [...new Set(dates)].sort());
});

test('weekends and holidays are days off, festivals are not', () => {
  const holidays = [
    { date: '2026-11-10', name: 'Founders Day', kind: 'holiday' },
    { date: '2026-11-11', name: 'Lantern Festival', kind: 'festival' },
  ];
  assert.equal(dayOffReason('2026-11-10', holidays), 'Founders Day');
  assert.equal(dayOffReason('2026-11-11', holidays), null);
  assert.equal(dayOffReason('2026-11-13', holidays), null); // Friday
  assert.equal(dayOffReason('2026-11-14', holidays), 'Weekend');
  assert.equal(dayOffReason('2026-11-15', holidays), 'Weekend');
});

describe('calendar with a database', needsDatabase, () => {
  let app;
  let passwordHash;
  let admin;
  let nimal;
  let nimalAgent;

  before(async () => {
    await connectTestDatabase('calendar');
    passwordHash = await hashPassword(PASSWORD);
  });
  beforeEach(async () => {
    await clearTestDatabase();
    app = createApp();
    admin = await login(await createUser('admin@example.com', { role: ROLES.ADMIN }));
    nimal = await createUser('nimal@example.com', {
      fullName: 'Nimal Perera',
      employeeId: 'EMP-0001',
      createdAt: new Date('2026-10-31T09:00:00+05:30'),
    });
    nimalAgent = await login(nimal);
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

  // Works from 09:00 in Colombo.
  function work(date, hours) {
    const checkInAt = new Date(`${date}T09:00:00+05:30`);
    return AttendanceSession.create({
      employee: nimal._id,
      workDate: date,
      checkInAt,
      checkOutAt: new Date(checkInAt.getTime() + hours * 3_600_000),
      status: 'closed',
    });
  }

  const leave = (startDate, endDate, status, employee = nimal) =>
    LeaveRequest.create({
      employee: employee._id,
      kind: 'leave',
      startDate,
      endDate,
      reason: 'Family',
      status,
    });
  const show = async (month, agent = admin) =>
    (await agent.get(CALENDAR).query({ month })).body;
  const report = async (query) =>
    (await admin.get('/api/reports/attendance').query({ employeeId: nimal.id, ...query })).body;

  test('everyone sees the holidays of a month', async () => {
    for (const agent of [admin, nimalAgent]) {
      const body = await show('2027-01', agent);
      assert.equal(body.hasHolidayList, true);
      assert.deepEqual(
        body.holidays.map(({ date, name }) => [date, name]),
        [
          ['2027-01-15', 'Tamil Thai Pongal Day'],
          ['2027-01-22', 'Duruthu Full Moon Poya Day'],
        ],
      );
    }
    assert.equal((await show('2040-01')).hasHolidayList, false);
    assert.equal((await admin.get(CALENDAR)).body.month, toWorkDate(new Date()).slice(0, 7));
    for (const month of ['', '2026-13', '2026']) {
      assert.equal((await admin.get(CALENDAR).query({ month })).status, 400);
    }
  });

  test('administrators add and remove holidays, and can bring one back', async () => {
    const pongal = { date: '2027-01-15', name: 'Tamil Thai Pongal Day' };
    const party = { date: '2027-01-08', name: 'Staff / family day', kind: 'festival' };
    const names = async () => (await show('2027-01')).holidays.map(({ name }) => name);

    assert.equal((await admin.post(HOLIDAYS).send(party)).status, 201);
    assert.equal((await admin.post(HOLIDAYS).send(party)).status, 409);
    assert.equal((await admin.post(HOLIDAYS).send({ ...pongal, kind: 'holiday' })).status, 409);
    assert.equal((await names())[0], party.name);

    for (const { date, name } of [party, pongal]) {
      assert.equal((await admin.delete(HOLIDAYS).query({ date, name })).status, 204);
      assert.equal((await admin.delete(HOLIDAYS).query({ date, name })).status, 404);
    }
    assert.deepEqual(await names(), ['Duruthu Full Moon Poya Day']);

    assert.equal((await admin.post(HOLIDAYS).send({ ...pongal, kind: 'festival' })).status, 201);
    assert.equal((await show('2027-01')).holidays[0].kind, 'festival');
  });

  test('employees cannot change holidays and bad input is refused', async () => {
    const holiday = { date: '2027-01-08', name: 'Day off', kind: 'holiday' };
    assert.equal((await nimalAgent.post(HOLIDAYS).send(holiday)).status, 403);
    assert.equal((await nimalAgent.delete(HOLIDAYS).query(holiday)).status, 403);
    for (const [field, value] of [
      ['date', '2027-02-30'],
      ['name', ' '],
      ['kind', 'party'],
    ]) {
      const res = await admin.post(HOLIDAYS).send({ ...holiday, [field]: value });
      assert.equal(res.status, 400);
      assert.ok(res.body.error.details[field]);
    }
  });

  test('employees see only their own leave, administrators everyone’s', async () => {
    const kamala = await createUser('kamala@example.com', { fullName: 'Kamala Silva' });
    await leave('2026-10-30', '2026-11-03', 'approved');
    await leave('2026-11-10', '2026-11-10', 'pending', kamala);
    await leave('2026-11-12', '2026-11-12', 'declined');
    const people = async (agent) =>
      (await show('2026-11', agent)).leave.map(({ employeeName }) => employeeName);
    assert.deepEqual(await people(admin), ['Nimal Perera', 'Kamala Silva']);
    assert.deepEqual(await people(nimalAgent), ['Nimal Perera']);
  });

  test('all work on weekends and holidays is overtime', async () => {
    await work('2026-11-13', 9); // Friday
    await work('2026-11-14', 4); // Saturday
    await work('2026-11-15', 2); // Sunday
    await work('2026-11-24', 3); // Ill Full Moon Poya Day, a Tuesday
    const body = await report({ month: '2026-11' });
    assert.deepEqual(
      body.days.map((day) => [day.date, day.dayOff, day.requiredMinutes, day.balanceMinutes]),
      [
        ['2026-11-24', 'Ill Full Moon Poya Day', 0, 180],
        ['2026-11-15', 'Weekend', 0, 120],
        ['2026-11-14', 'Weekend', 0, 240],
        ['2026-11-13', null, 480, 60],
      ],
    );
    assert.equal(body.overtimeMinutes, 600);
    assert.equal(body.missingMinutes, 0);
  });

  test('approved and unapproved leave count working days only', async () => {
    await work('2026-11-02', 8);
    await leave('2026-11-05', '2026-11-10', 'approved'); // Thursday to Tuesday
    await leave('2026-11-11', '2026-11-11', 'declined');
    await leave('2026-11-12', '2026-11-12', 'pending');
    await leave('2026-11-13', '2026-11-13', 'cancelled');

    const body = await report({ month: '2026-11' });
    // 21 weekdays, one of them a Poya day and one worked.
    assert.equal(body.approvedLeaveDays, 4);
    assert.equal(body.unapprovedLeaveDays, 15);
    const byDate = new Map(body.absences.map((absence) => [absence.date, absence]));
    assert.equal(byDate.get('2026-11-05').isApproved, true);
    assert.equal(byDate.get('2026-11-11').requestStatus, 'declined');
    assert.equal(byDate.get('2026-11-12').requestStatus, 'pending');
    assert.equal(byDate.get('2026-11-13').requestStatus, null);
    for (const date of ['2026-11-02', '2026-11-07', '2026-11-08', '2026-11-24']) {
      assert.equal(byDate.has(date), false, date);
    }
    assert.deepEqual((await report({ month: '2026-10' })).absences, []); // before they joined
    assert.equal((await report({ day: '2026-11-11' })).unapprovedLeaveDays, 1);
    const year = await report({ year: '2026' });
    assert.equal(year.approvedLeaveDays, 4);
    assert.ok(year.unapprovedLeaveDays > 15);
  });

  test('today and days while deactivated are not unapproved leave', async () => {
    const today = toWorkDate(new Date());
    const month = today.slice(0, 7);
    assert.ok((await report({ month })).absences.every(({ date }) => date !== today));

    await User.updateOne(
      { _id: nimal._id },
      { inactivePeriods: [{ fromDate: '2026-11-04', toDate: '2026-11-26' }] },
    );
    const { absences } = await report({ month: '2026-11' });
    assert.deepEqual(
      absences.map(({ date }) => date),
      ['2026-11-30', '2026-11-27', '2026-11-03', '2026-11-02'],
    );
  });

  test('deactivating and reactivating records the inactive days', async () => {
    const today = toWorkDate(new Date());
    const setActive = (isActive) =>
      admin.patch(`/api/employees/${nimal.id}/status`).send({ isActive });
    const periods = async () =>
      (await User.findById(nimal.id).lean()).inactivePeriods;

    for (const isActive of [false, false]) assert.equal((await setActive(isActive)).status, 200);
    assert.deepEqual(await periods(), [{ fromDate: today }]);
    await setActive(true);
    assert.deepEqual(await periods(), [{ fromDate: today, toDate: today }]);
    await setActive(false);
    assert.deepEqual(await periods(), [{ fromDate: today, toDate: today }, { fromDate: today }]);
    assert.equal(nextDay('2026-12-31'), '2027-01-01');
  });
});
