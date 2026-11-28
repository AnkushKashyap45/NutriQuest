const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const app = require('../app');
const { pool } = require('../config/db');

let server;
let baseUrl;
const createdEmails = [];

function uniqueEmail(prefix) {
  const email = `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2, 8)}@test.local`;
  createdEmails.push(email);
  return email;
}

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
  if (createdEmails.length > 0) {
    await pool.query('DELETE FROM users WHERE email IN (?)', [createdEmails]);
  }
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await pool.end();
});

test('POST /api/auth/register creates a child user, hashes password, and ignores role tampering', async () => {
  const email = uniqueEmail('child');
  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Maya Explorer',
      email: email.toUpperCase(),
      password: 'Password1',
      confirmPassword: 'Password1',
      role: 'admin',
    }),
  });

  assert.equal(res.status, 201);
  const body = await res.json();
  assert.equal(body.success, true);
  assert.ok(body.data.token);
  assert.equal(body.data.user.name, 'Maya Explorer');
  assert.equal(body.data.user.email, email);
  assert.equal(body.data.user.role, 'child');
  assert.equal(body.data.user.password_hash, undefined);
  assert.equal(body.data.user.passwordHash, undefined);

  const [progressRows] = await pool.query('SELECT id FROM learning_progress WHERE user_id = ?', [body.data.user.id]);
  assert.equal(progressRows.length, 1);
});

test('POST /api/auth/register rejects duplicate email and weak passwords', async () => {
  const email = uniqueEmail('dup');
  const first = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Leo', email, password: 'Password1' }),
  });
  assert.equal(first.status, 201);

  const duplicate = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Leo Two', email: email.toUpperCase(), password: 'Password1' }),
  });
  assert.equal(duplicate.status, 409);

  const weak = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Weak', email: uniqueEmail('weak'), password: 'short' }),
  });
  assert.equal(weak.status, 400);
});

test('Login, profile retrieval, profile/password update, and logout token revocation work end-to-end', async () => {
  const email = uniqueEmail('flow');
  const regRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Aria', email, password: 'Password1' }),
  });
  assert.equal(regRes.status, 201);

  const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'WrongPassword1' }),
  });
  assert.equal(badLogin.status, 401);

  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'Password1' }),
  });
  assert.equal(loginRes.status, 200);
  const loginBody = await loginRes.json();
  const token = loginBody.data.token;
  assert.ok(token);
  assert.equal(loginBody.data.user.password_hash, undefined);

  const profileRes = await fetch(`${baseUrl}/api/users/profile`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(profileRes.status, 200);
  const profileBody = await profileRes.json();
  assert.equal(profileBody.data.user.email, email);

  const roleTamper = await fetch(`${baseUrl}/api/users/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ role: 'admin' }),
  });
  assert.equal(roleTamper.status, 403);

  const badCurrentPwd = await fetch(`${baseUrl}/api/users/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ currentPassword: 'Wrong1234', newPassword: 'NewPassword2' }),
  });
  assert.equal(badCurrentPwd.status, 401);

  const updateRes = await fetch(`${baseUrl}/api/users/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      name: 'Aria Updated',
      currentPassword: 'Password1',
      newPassword: 'NewPassword2',
    }),
  });
  assert.equal(updateRes.status, 200);
  const updateBody = await updateRes.json();
  assert.equal(updateBody.data.user.name, 'Aria Updated');

  const reloginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'NewPassword2' }),
  });
  assert.equal(reloginRes.status, 200);

  const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(logoutRes.status, 200);

  const afterLogoutProfile = await fetch(`${baseUrl}/api/users/profile`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(afterLogoutProfile.status, 401);
});

test('Role-based authorization blocks child accounts and allows real admin accounts on /api/admin/*', async () => {
  const childEmail = uniqueEmail('rbac_child');
  const childReg = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Child User', email: childEmail, password: 'Password1' }),
  });
  const childToken = (await childReg.json()).data.token;

  const childAdminReq = await fetch(`${baseUrl}/api/admin/overview`, {
    headers: { Authorization: `Bearer ${childToken}` },
  });
  assert.equal(childAdminReq.status, 403);

  const adminEmail = uniqueEmail('rbac_admin');
  const adminHash = await bcrypt.hash('AdminPass1', 10);
  await pool.query(
    "INSERT INTO users (name, email, password_hash, role) VALUES ('Admin User', ?, ?, 'admin')",
    [adminEmail, adminHash],
  );

  const adminLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: adminEmail, password: 'AdminPass1' }),
  });
  assert.equal(adminLogin.status, 200);
  const adminToken = (await adminLogin.json()).data.token;

  const adminReq = await fetch(`${baseUrl}/api/admin/overview`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(adminReq.status, 200);
  const adminReqBody = await adminReq.json();
  assert.equal(adminReqBody.success, true);
});
