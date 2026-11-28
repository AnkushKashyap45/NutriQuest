const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');

function signAccessToken(user) {
  return jwt.sign(
    {
      id: user.id,
      role: user.role,
      email: user.email,
      name: user.name,
    },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn },
  );
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function getTokenExpiryDate(decodedToken) {
  if (decodedToken && typeof decodedToken.exp === 'number') {
    return new Date(decodedToken.exp * 1000);
  }
  return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
}

module.exports = {
  signAccessToken,
  hashToken,
  getTokenExpiryDate,
};
