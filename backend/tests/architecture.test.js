const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../app');
const { pool } = require('../config/db');

let server;
let baseUrl;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await pool.end();
});

test('GET /api/health returns 200 with server status', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.data.status, 'ok');
  assert.equal(body.data.database.connected, true);
});

test('Protected progress routes require authentication (401)', async () => {
  const res = await fetch(`${baseUrl}/api/progress/summary`);
  assert.equal(res.status, 401);
  const body = await res.json();
  assert.equal(body.success, false);
});

test('Protected routes reject requests without Bearer token (401)', async () => {
  const res = await fetch(`${baseUrl}/api/users/profile`);
  assert.equal(res.status, 401);
  const body = await res.json();
  assert.equal(body.success, false);
});

test('Protected routes reject forged/invalid Bearer token (401)', async () => {
  const res = await fetch(`${baseUrl}/api/users/profile`, {
    headers: { Authorization: 'Bearer invalid.jwt.token' },
  });
  assert.equal(res.status, 401);
  const body = await res.json();
  assert.equal(body.success, false);
});

test('Unknown routes return 404 JSON error', async () => {
  const res = await fetch(`${baseUrl}/api/does-not-exist`);
  assert.equal(res.status, 404);
  const body = await res.json();
  assert.equal(body.success, false);
});

test('Malformed JSON payload returns 400 JSON error', async () => {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"bad":',
  });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.success, false);
});

test('Disallowed CORS origin is rejected with 403', async () => {
  const res = await fetch(`${baseUrl}/api/health`, {
    headers: { Origin: 'http://evil-example.test' },
  });
  assert.equal(res.status, 403);
  const body = await res.json();
  assert.equal(body.success, false);
});
