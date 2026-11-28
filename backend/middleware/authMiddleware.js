const jwt = require('jsonwebtoken');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const userModel = require('../models/userModel');
const { hashToken } = require('../utils/token');

/**
 * Verifies Bearer JWT, rejects revoked tokens, and attaches the live DB user to req.user.
 */
const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required. Please sign in.', 401);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError('Authentication token is missing.', 401);
  }

  const decoded = jwt.verify(token, env.jwt.secret);
  const tokenHash = hashToken(token);

  if (await userModel.isTokenRevoked(tokenHash)) {
    throw new AppError('Your session has ended. Please sign in again.', 401);
  }

  const user = await userModel.findById(decoded.id);
  if (!user) {
    throw new AppError('User account no longer exists. Please sign in again.', 401);
  }

  req.user = user;
  req.token = token;
  req.tokenDecoded = decoded;
  next();
});

module.exports = authenticate;
