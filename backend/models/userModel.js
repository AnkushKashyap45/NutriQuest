const { pool } = require('../config/db');

const PUBLIC_USER_COLUMNS = 'id, name, email, role, created_at, updated_at';

function formatUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function findByEmailWithPassword(email) {
  const [rows] = await pool.query(
    `SELECT id, name, email, password_hash, role, created_at, updated_at
     FROM users
     WHERE email = ?
     LIMIT 1`,
    [email],
  );
  return rows[0] || null;
}

async function emailExists(email, excludeUserId = null) {
  const query = excludeUserId
    ? 'SELECT id FROM users WHERE email = ? AND id <> ? LIMIT 1'
    : 'SELECT id FROM users WHERE email = ? LIMIT 1';
  const params = excludeUserId ? [email, excludeUserId] : [email];
  const [rows] = await pool.query(query, params);
  return rows.length > 0;
}

async function findById(id) {
  const [rows] = await pool.query(
    `SELECT ${PUBLIC_USER_COLUMNS}
     FROM users
     WHERE id = ?
     LIMIT 1`,
    [id],
  );
  return formatUser(rows[0]);
}

async function findByIdWithPassword(id) {
  const [rows] = await pool.query(
    `SELECT id, name, email, password_hash, role, created_at, updated_at
     FROM users
     WHERE id = ?
     LIMIT 1`,
    [id],
  );
  return rows[0] || null;
}

async function createUser({ name, email, passwordHash, role = 'child' }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [result] = await connection.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES (?, ?, ?, ?)`,
      [name, email, passwordHash, role],
    );

    const userId = result.insertId;

    await connection.query(
      `INSERT IGNORE INTO learning_progress (user_id)
       VALUES (?)`,
      [userId],
    );

    await connection.commit();
    return findById(userId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function updateUserProfile(id, { name, email, passwordHash }) {
  const fields = [];
  const params = [];

  if (typeof name === 'string') {
    fields.push('name = ?');
    params.push(name);
  }
  if (typeof email === 'string') {
    fields.push('email = ?');
    params.push(email);
  }
  if (typeof passwordHash === 'string') {
    fields.push('password_hash = ?');
    params.push(passwordHash);
  }

  if (fields.length === 0) {
    return findById(id);
  }

  params.push(id);
  await pool.query(
    `UPDATE users SET ${fields.join(', ')} WHERE id = ?`,
    params,
  );

  return findById(id);
}

async function revokeToken({ tokenHash, userId, expiresAt }) {
  await pool.query(
    `DELETE FROM revoked_tokens WHERE expires_at < UTC_TIMESTAMP()`,
  );
  await pool.query(
    `INSERT IGNORE INTO revoked_tokens (token_hash, user_id, expires_at)
     VALUES (?, ?, ?)`,
    [tokenHash, userId, expiresAt],
  );
}

async function isTokenRevoked(tokenHash) {
  const [rows] = await pool.query(
    `SELECT id FROM revoked_tokens WHERE token_hash = ? LIMIT 1`,
    [tokenHash],
  );
  return rows.length > 0;
}

module.exports = {
  findByEmailWithPassword,
  emailExists,
  findById,
  findByIdWithPassword,
  createUser,
  updateUserProfile,
  revokeToken,
  isTokenRevoked,
};
