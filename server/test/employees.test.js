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
import { ROLES, User } from '../src/models/User.js';
import { hashPassword } from '../src/utils/password.js';

const ADMIN = { email: 'admin@example.com', password: 'AdminPass1' };
const DETAILS = {
  fullName: 'Nimal Perera',
  email: 'nimal@example.com',
  phone: '077 123 4567',
  department: 'Operations',
  designation: 'Driver Coordinator',
};
const UNKNOWN_ID = 'a'.repeat(24);

test('employee routes need a login', async () => {
  const app = createApp();
  assert.equal((await request(app).get('/api/employees')).status, 401);
  assert.equal((await request(app).post('/api/employees').send(DETAILS)).status, 401);
});

describe('employees with a database', needsDatabase, () => {
  let app;
  let admin;
  let adminHash;

  before(async () => {
    await connectTestDatabase('employees');
    adminHash = await hashPassword(ADMIN.password);
  });
  beforeEach(async () => {
    await clearTestDatabase();
    await User.create({
      fullName: 'Admin',
      email: ADMIN.email,
      role: ROLES.ADMIN,
      passwordHash: adminHash,
    });
    app = createApp();
    admin = request.agent(app);
    assert.equal((await login(admin, ADMIN.email, ADMIN.password)).status, 200);
  });
  after(async () => {
    await clearTestDatabase();
    await disconnectDatabase();
  });

  function login(agent, email, password) {
    return agent.post('/api/auth/login').send({ email, password });
  }

  async function addEmployee(fields = {}) {
    const res = await admin.post('/api/employees').send({ ...DETAILS, ...fields });
    assert.equal(res.status, 201);
    return res.body;
  }

  // Logs in with the temporary password and replaces it.
  async function activateEmployee({ employee, temporaryPassword }) {
    const agent = request.agent(app);
    assert.equal((await login(agent, employee.email, temporaryPassword)).status, 200);
    const res = await agent
      .post('/api/auth/change-password')
      .send({ currentPassword: temporaryPassword, newPassword: 'Permanent2' });
    assert.equal(res.status, 200);
    return agent;
  }

  test('a new employee gets an ID and a temporary password that must be changed', async () => {
    const { employee, temporaryPassword } = await addEmployee({ role: 'admin', employeeId: 'X' });
    assert.equal(employee.employeeId, 'EMP-0001');
    assert.equal(employee.role, ROLES.EMPLOYEE);
    assert.equal(employee.mustChangePassword, true);

    const res = await login(request(app), employee.email, temporaryPassword);
    assert.equal(res.status, 200);
    assert.equal(res.body.user.mustChangePassword, true);

    const profile = await admin.get(`/api/employees/${employee.id}`);
    assert.deepEqual(profile.body.employee, employee);
    assert.equal(profile.body.requiredHours.minutesPerDay, 480); // the default
    assert.deepEqual(profile.body.requiredHours.changes, []);
  });

  test('employees added at the same time get different IDs', async () => {
    const added = await Promise.all(
      [1, 2, 3, 4].map((n) => addEmployee({ email: `e${n}@example.com` })),
    );
    const ids = added.map(({ employee }) => employee.employeeId).sort();
    assert.deepEqual(ids, ['EMP-0001', 'EMP-0002', 'EMP-0003', 'EMP-0004']);
  });

  test('create reports every invalid field', async () => {
    const empty = await admin.post('/api/employees').send({});
    assert.equal(empty.status, 400);
    assert.deepEqual(Object.keys(empty.body.error.details).sort(), Object.keys(DETAILS).sort());

    const bad = await admin
      .post('/api/employees')
      .send({ ...DETAILS, fullName: '   ', email: 'nope', phone: 'call me' });
    assert.deepEqual(Object.keys(bad.body.error.details).sort(), ['email', 'fullName', 'phone']);
  });

  test('an email can only be used once, whether adding or editing', async () => {
    await addEmployee();
    const { employee: other } = await addEmployee({ email: 'other@example.com' });

    const created = await admin
      .post('/api/employees')
      .send({ ...DETAILS, email: 'NIMAL@example.com' });
    const edited = await admin
      .patch(`/api/employees/${other.id}`)
      .send({ email: DETAILS.email });
    for (const res of [created, edited]) {
      assert.equal(res.status, 409);
      assert.equal(res.body.error.code, 'EMAIL_TAKEN');
      assert.ok(res.body.error.details.email);
    }
  });

  test('simultaneous requests cannot create the same email twice', async () => {
    const results = await Promise.all(
      [1, 2].map(() => admin.post('/api/employees').send(DETAILS)),
    );
    assert.deepEqual(results.map((res) => res.status).sort(), [201, 409]);
  });

  test('list leaves out administrators and search matches text literally', async () => {
    await addEmployee();
    await addEmployee({
      fullName: 'Kamala Silva',
      email: 'kamala@example.com',
      department: 'Finance (HQ)',
    });
    const search = async (text) => {
      const res = await admin.get('/api/employees').query({ search: text });
      assert.equal(res.status, 200);
      return res.body.employees.map((employee) => employee.fullName);
    };

    assert.deepEqual(await search(''), ['Nimal Perera', 'Kamala Silva']);
    assert.deepEqual(await search(' kamala '), ['Kamala Silva']);
    assert.deepEqual(await search('emp-0001'), ['Nimal Perera']);
    assert.deepEqual(await search('(hq)'), ['Kamala Silva']);
    assert.deepEqual(await search('.*'), []);
    assert.deepEqual(await search('('), ['Kamala Silva']);
    assert.ok(!(await admin.get('/api/employees')).text.includes('passwordHash'));
  });

  test('edit changes profile details and nothing else', async () => {
    const { employee } = await addEmployee();
    const res = await admin.patch(`/api/employees/${employee.id}`).send({
      designation: 'Team Lead',
      role: 'admin',
      isActive: false,
      employeeId: 'EMP-9999',
      passwordHash: 'x',
    });
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.employee, { ...employee, designation: 'Team Lead' });
  });

  test('a deactivated employee is locked out until reactivated', async () => {
    const added = await addEmployee();
    const agent = await activateEmployee(added);
    const setActive = (isActive) =>
      admin.patch(`/api/employees/${added.employee.id}/status`).send({ isActive });

    assert.equal((await setActive(false)).body.employee.isActive, false);
    assert.equal((await agent.get('/api/auth/me')).status, 401);
    const refused = await login(request(app), DETAILS.email, 'Permanent2');
    assert.equal(refused.body.error.code, 'ACCOUNT_DEACTIVATED');

    assert.equal((await setActive(true)).body.employee.isActive, true);
    assert.equal((await agent.get('/api/auth/me')).status, 401); // the old login stays ended
    assert.equal((await login(request(app), DETAILS.email, 'Permanent2')).status, 200);
    assert.equal((await setActive('no')).status, 400);
  });

  test('a password reset ends old logins and gives a new temporary password', async () => {
    const added = await addEmployee();
    const agent = await activateEmployee(added);
    const res = await admin.post(`/api/employees/${added.employee.id}/reset-password`);
    assert.equal(res.status, 200);
    assert.equal(res.body.employee.mustChangePassword, true);

    assert.equal((await agent.get('/api/auth/me')).status, 401);
    assert.equal((await login(request(app), DETAILS.email, 'Permanent2')).status, 401);
    const again = await login(request(app), DETAILS.email, res.body.temporaryPassword);
    assert.equal(again.status, 200);
  });

  test('a promoted employee becomes an administrator and keeps their login', async () => {
    const added = await addEmployee();
    const agent = await activateEmployee(added);
    const path = `/api/employees/${added.employee.id}`;
    const res = await admin.post(`${path}/promote`);
    assert.equal(res.status, 200);
    assert.equal(res.body.user.role, ROLES.ADMIN);

    const list = await agent.get('/api/employees');
    assert.equal(list.status, 200);
    assert.deepEqual(list.body.employees, []);
    assert.equal((await agent.post('/api/attendance/check-in')).status, 403);
    assert.equal((await admin.get(path)).status, 404);
    assert.equal((await admin.post(`${path}/promote`)).status, 404);
  });

  test('a deactivated or checked-in employee cannot be promoted', async () => {
    const added = await addEmployee();
    const agent = await activateEmployee(added);
    const path = `/api/employees/${added.employee.id}`;

    assert.equal((await agent.post('/api/attendance/check-in')).status, 201);
    const checkedIn = await admin.post(`${path}/promote`);
    assert.equal(checkedIn.status, 409);
    assert.equal(checkedIn.body.error.code, 'EMPLOYEE_CHECKED_IN');
    assert.equal((await agent.post('/api/attendance/check-out')).status, 200);

    await admin.patch(`${path}/status`).send({ isActive: false });
    const deactivated = await admin.post(`${path}/promote`);
    assert.equal(deactivated.status, 409);
    assert.equal(deactivated.body.error.code, 'EMPLOYEE_DEACTIVATED');
    assert.equal((await User.findById(added.employee.id)).role, ROLES.EMPLOYEE);

    await admin.patch(`${path}/status`).send({ isActive: true });
    assert.equal((await admin.post(`${path}/promote`)).status, 200);
  });

  test('employees cannot use any of these routes', async () => {
    const added = await addEmployee();
    const agent = await activateEmployee(added);
    const path = `/api/employees/${added.employee.id}`;
    const responses = [
      await agent.get('/api/employees'),
      await agent.post('/api/employees').send(DETAILS),
      await agent.get(path),
      await agent.patch(path).send({ fullName: 'Changed' }),
      await agent.patch(`${path}/status`).send({ isActive: false }),
      await agent.post(`${path}/reset-password`),
      await agent.post(`${path}/promote`),
    ];
    for (const res of responses) assert.equal(res.status, 403);
  });

  test('administrators, unknown and malformed IDs are not found', async () => {
    const adminUser = await User.findOne({ role: ROLES.ADMIN });
    for (const id of [adminUser.id, UNKNOWN_ID, 'nonsense']) {
      const path = `/api/employees/${id}`;
      const responses = [
        await admin.get(path),
        await admin.patch(path).send({ fullName: 'Changed' }),
        await admin.patch(`${path}/status`).send({ isActive: false }),
        await admin.post(`${path}/reset-password`),
        await admin.post(`${path}/promote`),
      ];
      for (const res of responses) assert.equal(res.status, 404);
    }
  });
});
