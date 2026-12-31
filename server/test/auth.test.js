import {
  clearTestDatabase,
  connectTestDatabase,
  disconnectDatabase,
  needsDatabase,
} from './setup.js';
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import cookieParser from 'cookie-parser';
import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { requireAuth, requireRole } from '../src/middleware/auth.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { ROLES, User } from '../src/models/User.js';
import { hashPassword } from '../src/utils/password.js';

const PASSWORD = 'Temporary1';
const NEW_PASSWORD = 'Permanent2';

describe('auth without a database', () => {
  const app = createApp();

  test('login validates its input', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'nope' });
    assert.equal(res.status, 400);
    assert.deepEqual(Object.keys(res.body.error.details).sort(), ['email', 'password']);
  });

  test('login refuses query objects in place of text', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: { $ne: null }, password: { $ne: null } });
    assert.equal(res.status, 400);
  });

  test('protected routes need a valid token', async () => {
    const forged = jwt.sign({ version: 0 }, 'another-secret', { subject: 'a'.repeat(24) });
    for (const cookie of ['', 'token=garbage', `token=${forged}`]) {
      const res = await request(app).get('/api/auth/me').set('Cookie', cookie);
      assert.equal(res.status, 401);
    }
  });
});

describe('auth with a database', needsDatabase, () => {
  let app;
  let passwordHash;

  before(async () => {
    await connectTestDatabase('auth');
    passwordHash = await hashPassword(PASSWORD);
  });
  beforeEach(async () => {
    await clearTestDatabase();
    app = createApp(); // fresh limiters for each test
  });
  after(async () => {
    await clearTestDatabase();
    await disconnectDatabase();
  });

  function createUser(fields = {}) {
    return User.create({
      fullName: 'Test User',
      email: 'user@example.com',
      role: ROLES.EMPLOYEE,
      passwordHash,
      ...fields,
    });
  }

  function login(agent, password = PASSWORD, email = 'user@example.com') {
    return agent.post('/api/auth/login').send({ email, password });
  }

  // A minimal app with one page per role, using the real middleware.
  function createRoleApp() {
    const roleApp = express();
    roleApp.use(cookieParser());
    for (const role of Object.values(ROLES)) {
      roleApp.get(`/${role}`, requireAuth, requireRole(role), (req, res) => res.json({}));
    }
    roleApp.use(errorHandler);
    return roleApp;
  }

  test('login sets a protected cookie and never returns the hash', async () => {
    await createUser();
    const res = await login(request(app), PASSWORD, ' USER@example.com ');
    assert.equal(res.status, 200);
    assert.equal(res.body.user.email, 'user@example.com');
    assert.ok(!res.text.includes('passwordHash'));
    assert.match(res.headers['set-cookie'][0], /HttpOnly/);
    assert.match(res.headers['set-cookie'][0], /SameSite=Lax/);
  });

  test('a wrong password and an unknown email get the same answer', async () => {
    await createUser();
    const wrong = await login(request(app), 'Wrong1234');
    const unknown = await login(request(app), PASSWORD, 'nobody@example.com');
    assert.equal(wrong.status, 401);
    assert.equal(unknown.status, 401);
    assert.deepEqual(wrong.body, unknown.body);
  });

  test('a deactivated user cannot log in and loses an existing session', async () => {
    const user = await createUser();
    const agent = request.agent(app);
    await login(agent);
    assert.equal((await agent.get('/api/auth/me')).status, 200);

    user.isActive = false;
    await user.save();
    assert.equal((await agent.get('/api/auth/me')).status, 401);
    assert.equal((await login(agent)).body.error.code, 'ACCOUNT_DEACTIVATED');
  });

  test('logout ends the session', async () => {
    await createUser();
    const agent = request.agent(app);
    await login(agent);
    assert.equal((await agent.post('/api/auth/logout')).status, 204);
    assert.equal((await agent.get('/api/auth/me')).status, 401);
  });

  test('a temporary password must be changed before using role pages', async () => {
    await createUser({ mustChangePassword: true });
    const agent = request.agent(app);
    const cookie = (await login(agent)).headers['set-cookie'][0].split(';')[0];
    const roleApp = createRoleApp();

    const blocked = await request(roleApp).get('/employee').set('Cookie', cookie);
    assert.equal(blocked.status, 403);
    assert.equal(blocked.body.error.code, 'PASSWORD_CHANGE_REQUIRED');

    const changed = await agent
      .post('/api/auth/change-password')
      .send({ currentPassword: PASSWORD, newPassword: NEW_PASSWORD });
    assert.equal(changed.status, 200);
    assert.equal(changed.body.user.mustChangePassword, false);

    const newCookie = changed.headers['set-cookie'][0].split(';')[0];
    assert.equal((await request(roleApp).get('/employee').set('Cookie', newCookie)).status, 200);
    // The token from before the change no longer works.
    assert.equal((await request(roleApp).get('/employee').set('Cookie', cookie)).status, 401);
    assert.equal((await login(request(app), PASSWORD)).status, 401);
    assert.equal((await login(request(app), NEW_PASSWORD)).status, 200);
  });

  test('change password refuses a wrong, reused or weak password', async () => {
    await createUser();
    const agent = request.agent(app);
    await login(agent);
    const change = (currentPassword, newPassword) =>
      agent.post('/api/auth/change-password').send({ currentPassword, newPassword });

    assert.equal((await change('Wrong1234', NEW_PASSWORD)).body.error.code, 'WRONG_PASSWORD');
    for (const bad of [PASSWORD, 'short1', 'lettersonly', '1234567890', `a1${'x'.repeat(80)}`]) {
      const res = await change(PASSWORD, bad);
      assert.equal(res.status, 400);
      assert.ok(res.body.error.details.newPassword);
    }
  });

  test('each role can only open its own pages', async () => {
    const roleApp = createRoleApp();
    for (const role of Object.values(ROLES)) {
      await createUser({ role, email: `${role}@example.com` });
      const res = await login(request(app), PASSWORD, `${role}@example.com`);
      const cookie = res.headers['set-cookie'][0].split(';')[0];
      for (const page of Object.values(ROLES)) {
        const { status } = await request(roleApp).get(`/${page}`).set('Cookie', cookie);
        assert.equal(status, page === role ? 200 : 403, `${role} opening ${page}`);
      }
    }
  });

  test('repeated failed logins are blocked', async () => {
    await createUser();
    for (let i = 0; i < 10; i += 1) {
      assert.equal((await login(request(app), 'Wrong1234')).status, 401);
    }
    assert.equal((await login(request(app))).status, 429);
  });

  test('guessing the current password is blocked after repeated failures', async () => {
    await createUser();
    const agent = request.agent(app);
    await login(agent);
    const change = (currentPassword) =>
      agent
        .post('/api/auth/change-password')
        .send({ currentPassword, newPassword: NEW_PASSWORD });

    for (let i = 0; i < 10; i += 1) {
      assert.equal((await change('Wrong1234')).status, 400);
    }
    assert.equal((await change(PASSWORD)).status, 429);
  });

  test('two accounts cannot share an email', async () => {
    await createUser();
    await assert.rejects(createUser({ email: 'USER@example.com' }), { code: 11000 });
  });
});
