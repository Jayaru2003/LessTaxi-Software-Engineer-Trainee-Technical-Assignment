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
import { EmployeePhoto } from '../src/models/EmployeePhoto.js';
import { ROLES, User } from '../src/models/User.js';
import { detectImageType } from '../src/utils/imageType.js';
import { hashPassword } from '../src/utils/password.js';

const PASSWORD = 'Permanent2';
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1]);
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>1</script></svg>');

test('image types are recognised by content', () => {
  assert.equal(detectImageType(JPEG), 'image/jpeg');
  assert.equal(detectImageType(PNG), 'image/png');
  assert.equal(detectImageType(Buffer.from('RIFF1234WEBPVP8 ')), 'image/webp');
  assert.equal(detectImageType(Buffer.from('RIFF1234WAVEfmt ')), null);
  assert.equal(detectImageType(SVG), null);
  assert.equal(detectImageType(Buffer.alloc(0)), null);
});

describe('photos with a database', needsDatabase, () => {
  let app;
  let passwordHash;
  let adminUser;
  let admin;
  let employee;
  let path;

  before(async () => {
    await connectTestDatabase('photos');
    passwordHash = await hashPassword(PASSWORD);
  });
  beforeEach(async () => {
    await clearTestDatabase();
    app = createApp();
    adminUser = await createUser('admin@example.com', { role: ROLES.ADMIN });
    employee = await createUser('nimal@example.com', { employeeId: 'EMP-0001' });
    admin = await login(adminUser);
    path = `/api/employees/${employee.id}/photo`;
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

  const upload = (data, type = 'image/jpeg', url = path, agent = admin) =>
    agent.put(url).set('Content-Type', type).send(data);

  test('a photo can be added, replaced and removed', async () => {
    assert.equal((await admin.get(path)).status, 404);

    const added = await upload(JPEG);
    assert.equal(added.status, 200);
    assert.ok(added.body.employee.photoVersion);
    const first = await admin.get(path);
    assert.equal(first.headers['content-type'], 'image/jpeg');
    assert.equal(first.headers['x-content-type-options'], 'nosniff');
    assert.match(first.headers['cache-control'], /^private/);
    assert.deepEqual(first.body, JPEG);

    const replaced = await upload(PNG, 'image/jpeg'); // the content decides, not the label
    assert.notEqual(replaced.body.employee.photoVersion, added.body.employee.photoVersion);
    const second = await admin.get(path);
    assert.equal(second.headers['content-type'], 'image/png');
    assert.deepEqual(second.body, PNG);
    assert.equal(await EmployeePhoto.countDocuments(), 1);

    const removed = await admin.delete(path);
    assert.equal(removed.body.employee.photoVersion, null);
    assert.equal((await admin.get(path)).status, 404);
    assert.equal(await EmployeePhoto.countDocuments(), 0);
  });

  test('anything but a small image is refused', async () => {
    for (const [data, type] of [
      [SVG, 'image/svg+xml'],
      [SVG, 'image/png'],
      [JPEG, 'application/pdf'],
      [Buffer.alloc(0), 'image/png'],
    ]) {
      const res = await upload(data, type);
      assert.equal(res.status, 400);
      assert.equal(res.body.error.code, 'INVALID_IMAGE');
    }
    const large = await upload(Buffer.concat([JPEG, Buffer.alloc(1024 * 1024)]));
    assert.equal(large.status, 413);
    assert.equal(await EmployeePhoto.countDocuments(), 0);
  });

  test('employees can see their own photo, but no other', async () => {
    const other = await createUser('kamala@example.com', { employeeId: 'EMP-0002' });
    const otherPath = `/api/employees/${other.id}/photo`;
    await upload(JPEG);
    await upload(PNG, 'image/png', otherPath);

    const agent = await login(employee);
    const own = await agent.get(path);
    assert.equal(own.status, 200);
    assert.deepEqual(own.body, JPEG);
    assert.ok((await agent.get('/api/auth/me')).body.user.photoVersion);
    assert.equal((await agent.get(otherPath)).status, 403);

    await User.updateOne({ _id: employee._id }, { mustChangePassword: true });
    assert.equal((await agent.get(path)).body.error.code, 'PASSWORD_CHANGE_REQUIRED');
  });

  test('a promoted employee still sees their own photo', async () => {
    await upload(JPEG);
    const agent = await login(employee);
    assert.equal((await admin.post(`/api/employees/${employee.id}/promote`)).status, 200);
    const own = await agent.get(path);
    assert.equal(own.status, 200);
    assert.deepEqual(own.body, JPEG);
  });

  test('only administrators can change photos, and only those of employees', async () => {
    const agent = await login(employee);
    assert.equal((await upload(JPEG, 'image/jpeg', path, agent)).status, 403);
    assert.equal((await agent.delete(path)).status, 403);
    assert.equal((await request(app).get(path)).status, 401);

    const adminPhoto = `/api/employees/${adminUser.id}/photo`;
    assert.equal((await upload(JPEG, 'image/jpeg', adminPhoto)).status, 404);
  });
});
