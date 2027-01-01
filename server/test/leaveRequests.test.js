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
import { LeaveRequest } from '../src/models/LeaveRequest.js';
import { Message } from '../src/models/Message.js';
import { ROLES, User } from '../src/models/User.js';
import { toWorkDate } from '../src/utils/dates.js';
import { hashPassword } from '../src/utils/password.js';

const PASSWORD = 'Permanent2';
const REQUESTS = '/api/leave-requests';
const CHATS = '/api/conversations';

// A calendar day relative to today, in the business timezone.
const day = (offset) =>
  new Date(Date.parse(toWorkDate(new Date())) + offset * 86_400_000).toISOString().slice(0, 10);

test('requests and messages need a login', async () => {
  const app = createApp();
  assert.equal((await request(app).post(REQUESTS)).status, 401);
  assert.equal((await request(app).get(REQUESTS)).status, 401);
  assert.equal((await request(app).get(CHATS)).status, 401);
  assert.equal((await request(app).get(`${CHATS}/unread`)).status, 401);
  assert.equal((await request(app).post(`${CHATS}/1/messages`)).status, 401);
});

describe('requests and messages with a database', needsDatabase, () => {
  let app;
  let passwordHash;
  let admin;
  let nimal;
  let nimalAgent;
  let kamala;
  let kamalaAgent;

  before(async () => {
    await connectTestDatabase('leave-requests');
    passwordHash = await hashPassword(PASSWORD);
  });
  beforeEach(async () => {
    await clearTestDatabase();
    app = createApp();
    admin = await login(
      await createUser('admin@example.com', { role: ROLES.ADMIN, fullName: 'Ada Admin' }),
    );
    nimal = await createUser('nimal@example.com', { employeeId: 'EMP-0001' });
    nimalAgent = await login(nimal);
    kamala = await createUser('kamala@example.com', { employeeId: 'EMP-0002' });
    kamalaAgent = await login(kamala);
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

  const askLeave = (from, to, agent = nimalAgent) =>
    agent
      .post(REQUESTS)
      .send({ kind: 'leave', startDate: day(from), endDate: day(to), reason: 'Family' });
  const askOff = (on, agent = nimalAgent) =>
    agent.post(REQUESTS).send({ kind: 'off', startDate: day(on), reason: 'Errand' });
  const decide = (id, status, note, agent = admin) =>
    agent.patch(`${REQUESTS}/${id}`).send({ status, note });
  const send = (agent, employee, text) =>
    agent.post(`${CHATS}/${employee.id}/messages`).send({ text });
  const unread = async (agent) => (await agent.get(`${CHATS}/unread`)).body;

  test('an employee asks for leave and a day off', async () => {
    const leave = await askLeave(1, 3);
    assert.equal(leave.status, 201);
    assert.equal(leave.body.request.status, 'pending');
    assert.equal(leave.body.request.endDate, day(3));

    const off = await askOff(0);
    assert.equal(off.status, 201);
    assert.equal(off.body.request.endDate, day(0));

    const { body } = await nimalAgent.get(`${REQUESTS}/mine`);
    assert.deepEqual(
      body.requests.map(({ kind }) => kind),
      ['off', 'leave'],
    );
    assert.deepEqual((await kamalaAgent.get(`${REQUESTS}/mine`)).body.requests, []);
  });

  test('invalid requests are refused with a message per field', async () => {
    assert.ok((await askOff(-1)).body.error.details.startDate);
    assert.ok((await askLeave(3, 1)).body.error.details.endDate);
    assert.equal((await askLeave(1, 90)).status, 201);
    assert.ok((await askLeave(100, 190)).body.error.details.endDate);

    const empty = await nimalAgent.post(REQUESTS).send({ kind: 'leave' });
    assert.equal(empty.status, 400);
    assert.deepEqual(Object.keys(empty.body.error.details).sort(), [
      'endDate',
      'reason',
      'startDate',
    ]);
    const unknown = await nimalAgent.post(REQUESTS).send({ kind: 'party' });
    assert.ok(unknown.body.error.details.kind);
  });

  test('the employee and status cannot be chosen in the request', async () => {
    await nimalAgent.post(REQUESTS).send({
      kind: 'off',
      startDate: day(1),
      reason: 'Errand',
      employee: kamala.id,
      status: 'approved',
    });
    const saved = await LeaveRequest.findOne();
    assert.equal(String(saved.employee), nimal.id);
    assert.equal(saved.status, 'pending');
  });

  test('requests of one employee cannot overlap until the first is given up', async () => {
    const first = await askLeave(1, 5);
    assert.equal((await askOff(5)).body.error.code, 'REQUEST_OVERLAP');
    assert.equal((await askOff(5, kamalaAgent)).status, 201);
    await nimalAgent.post(`${REQUESTS}/${first.body.request.id}/cancel`);
    assert.equal((await askOff(5)).status, 201);
  });

  test('a double click sends one request', async () => {
    const replies = await Promise.all([askOff(2), askOff(2), askOff(2)]);
    assert.deepEqual(replies.map(({ status }) => status).sort(), [201, 409, 409]);
    assert.equal(await LeaveRequest.countDocuments(), 1);
  });

  test('an administrator approves and the employee is told', async () => {
    const { id } = (await askLeave(1, 2)).body.request;
    assert.deepEqual(await unread(admin), { messages: 0, requests: 1 });

    const res = await decide(id, 'approved', 'Enjoy');
    assert.equal(res.status, 200);
    assert.equal(res.body.request.decidedBy, 'Ada Admin');
    assert.equal(res.body.request.decisionNote, 'Enjoy');
    assert.deepEqual(await unread(admin), { messages: 0, requests: 0 });
    assert.deepEqual(await unread(nimalAgent), { messages: 0, requests: 1 });

    await nimalAgent.post(`${REQUESTS}/mine/read`);
    assert.deepEqual(await unread(nimalAgent), { messages: 0, requests: 0 });
  });

  test('only an approval can be changed after a decision', async () => {
    const { id } = (await askOff(1)).body.request;
    assert.equal((await decide(id, 'approved')).status, 200);
    assert.equal((await decide(id, 'approved')).status, 409);
    assert.equal((await nimalAgent.post(`${REQUESTS}/${id}/cancel`)).status, 409);
    assert.equal((await decide(id, 'declined')).status, 200);
    assert.equal((await decide(id, 'approved')).body.error.code, 'REQUEST_CHANGED');
  });

  test('a decision must be approve or decline', async () => {
    const { id } = (await askOff(1)).body.request;
    assert.equal((await decide(id, 'cancelled')).status, 400);
    assert.equal((await decide('nope', 'approved')).status, 404);
  });

  test('employees cannot decide, list all or cancel requests of others', async () => {
    const { id } = (await askOff(1)).body.request;
    assert.equal((await decide(id, 'approved', '', nimalAgent)).status, 403);
    assert.equal((await nimalAgent.get(REQUESTS)).status, 403);
    assert.equal((await kamalaAgent.post(`${REQUESTS}/${id}/cancel`)).status, 404);
    assert.equal((await askOff(1, admin)).status, 403);
  });

  test('administrators list requests by status', async () => {
    const { id } = (await askOff(1)).body.request;
    await askOff(1, kamalaAgent);
    await decide(id, 'declined');
    const { body } = await admin.get(`${REQUESTS}?status=pending`);
    assert.deepEqual(
      body.requests.map(({ employee }) => employee.employeeId),
      ['EMP-0002'],
    );
    assert.equal((await admin.get(REQUESTS)).body.requests.length, 2);
  });

  test('an employee and an administrator exchange messages', async () => {
    assert.equal((await send(nimalAgent, nimal, '  Hello  ')).status, 201);
    assert.deepEqual(await unread(admin), { messages: 1, requests: 0 });
    const list = (await admin.get(CHATS)).body.conversations;
    assert.equal(list.length, 1);
    assert.equal(list[0].unread, 1);
    assert.equal(list[0].lastMessage.text, 'Hello');

    await admin.post(`${CHATS}/${nimal.id}/read`);
    assert.deepEqual(await unread(admin), { messages: 0, requests: 0 });
    await send(admin, nimal, 'Hi');
    assert.deepEqual(await unread(nimalAgent), { messages: 1, requests: 0 });

    const { body } = await nimalAgent.get(`${CHATS}/${nimal.id}`);
    assert.deepEqual(
      body.messages.map(({ text, fromAdmin }) => [text, fromAdmin]),
      [
        ['Hello', false],
        ['Hi', true],
      ],
    );
    assert.equal(body.messages[1].senderName, 'Ada Admin');
  });

  test('a conversation shows its requests', async () => {
    await askOff(1);
    const { body } = await admin.get(`${CHATS}/${nimal.id}`);
    assert.equal(body.requests.length, 1);
    assert.equal(body.requests[0].reason, 'Errand');
  });

  test('employees cannot reach the conversation of someone else', async () => {
    assert.equal((await nimalAgent.get(`${CHATS}/${kamala.id}`)).status, 403);
    assert.equal((await send(nimalAgent, kamala, 'Hi')).status, 403);
    assert.equal((await nimalAgent.post(`${CHATS}/${kamala.id}/read`)).status, 403);
    assert.equal((await nimalAgent.get(CHATS)).status, 403);
    assert.equal((await admin.get(`${CHATS}/nope`)).status, 404);
  });

  test('empty and very long messages are refused', async () => {
    assert.equal((await send(nimalAgent, nimal, '   ')).status, 400);
    assert.equal((await send(nimalAgent, nimal, 'a'.repeat(1001))).status, 400);
  });

  test('long conversations are read in pages', async () => {
    await Message.insertMany(
      Array.from({ length: 60 }, (_, index) => ({
        employee: nimal._id,
        sender: nimal._id,
        fromAdmin: false,
        text: `Message ${index}`,
      })),
    );
    const latest = (await admin.get(`${CHATS}/${nimal.id}`)).body;
    assert.equal(latest.messages.length, 50);
    assert.equal(latest.hasEarlier, true);
    assert.equal(latest.messages.at(-1).text, 'Message 59');
    const before = latest.messages[0].id;
    const earlier = (await admin.get(`${CHATS}/${nimal.id}?before=${before}`)).body;
    assert.equal(earlier.messages.length, 10);
    assert.equal(earlier.hasEarlier, false);
    assert.equal((await admin.get(`${CHATS}/${nimal.id}?before=nope`)).status, 400);
  });

  test('a promoted employee no longer counts as waiting', async () => {
    await askOff(1);
    await send(nimalAgent, nimal, 'Hello');
    await admin.post(`/api/employees/${nimal.id}/promote`);
    assert.deepEqual(await unread(admin), { messages: 0, requests: 0 });
    assert.deepEqual((await admin.get(REQUESTS)).body.requests, []);
    assert.deepEqual((await admin.get(CHATS)).body.conversations, []);
  });

  test('a temporary password must be changed first', async () => {
    await User.updateOne({ _id: nimal._id }, { mustChangePassword: true });
    assert.equal((await askOff(1)).status, 403);
    assert.equal((await nimalAgent.get(`${CHATS}/unread`)).status, 403);
    assert.equal((await send(nimalAgent, nimal, 'Hello')).status, 403);
  });
});
