import './setup.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import express from 'express';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

const app = createApp();

test('health reports 503 while the database is disconnected', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 503);
  assert.deepEqual(res.body, { status: 'unavailable', database: 'disconnected' });
});

test('unknown routes return a JSON 404', async () => {
  const res = await request(app).get('/api/nope');
  assert.equal(res.status, 404);
  assert.equal(res.body.error.code, 'NOT_FOUND');
});

test('malformed JSON returns 400', async () => {
  const res = await request(app)
    .post('/api/health')
    .set('Content-Type', 'application/json')
    .send('{"broken"');
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'INVALID_JSON');
});

test('other malformed requests return 4xx, not 500', async () => {
  const encoding = await request(app)
    .post('/api/health')
    .set('Content-Type', 'application/json')
    .set('Content-Encoding', 'nonsense')
    .send('{}');
  assert.equal(encoding.status, 415);
  assert.equal(encoding.body.error.code, 'BAD_REQUEST');
});

test('unexpected errors return a generic 500 without internal details', async (t) => {
  t.mock.method(console, 'error', () => {});
  const failing = express();
  failing.get('/', () => {
    throw new Error('secret detail');
  });
  failing.use(errorHandler);

  const res = await request(failing).get('/');
  assert.equal(res.status, 500);
  assert.equal(res.body.error.code, 'INTERNAL_ERROR');
  assert.ok(!res.text.includes('secret detail'));
});
