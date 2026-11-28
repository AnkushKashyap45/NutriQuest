const bcrypt = require('bcryptjs');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const { sanitizeText, isValidEmail, validateName, validatePassword } = require('../utils/validators');
const { signAccessToken, hashToken, getTokenExpiryDate } = require('../utils/token');
const userModel = require('../models/userModel');

const SALT_ROUNDS = 10;

const register = asyncHandler(async (req, res) => {
  const { name, email, password, confirmPassword } = req.body || {};

  const nameCheck = validateName(name);
  if (!nameCheck.valid) {
    throw new AppError(nameCheck.message, 400);
  }

  const normalizedEmail = sanitizeText(email).toLowerCase();
  if (!isValidEmail(normalizedEmail)) {
    throw new AppError('Please enter a valid email address.', 400);
  }

  const passwordCheck = validatePassword(password);
  if (!passwordCheck.valid) {
    throw new AppError(passwordCheck.message, 400);
  }

  if (confirmPassword !== undefined && password !== confirmPassword) {
    throw new AppError('The passwords do not match. Please try again.', 400);
  }

  if (await userModel.emailExists(normalizedEmail)) {
    throw new AppError('An account with this email already exists. Please sign in.', 409);
  }

  const passwordHash = await bcrypt.hash(passwordCheck.value, SALT_ROUNDS);
  const user = await userModel.createUser({
    name: nameCheck.value,
    email: normalizedEmail,
    passwordHash,
    role: 'child',
  });

  const token = signAccessToken(user);
  return sendSuccess(res, 201, 'Account created successfully.', { user, token });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  const normalizedEmail = sanitizeText(email).toLowerCase();

  if (!isValidEmail(normalizedEmail) || typeof password !== 'string' || !password) {
    throw new AppError('Please provide both a valid email and password.', 400);
  }

  const existingUser = await userModel.findByEmailWithPassword(normalizedEmail);
  if (!existingUser) {
    throw new AppError('Invalid email or password.', 401);
  }

  const passwordMatches = await bcrypt.compare(password, existingUser.password_hash);
  if (!passwordMatches) {
    throw new AppError('Invalid email or password.', 401);
  }

  const user = {
    id: existingUser.id,
    name: existingUser.name,
    email: existingUser.email,
    role: existingUser.role,
    createdAt: existingUser.created_at,
    updatedAt: existingUser.updated_at,
  };

  const token = signAccessToken(user);
  return sendSuccess(res, 200, 'Signed in successfully.', { user, token });
});

const logout = asyncHandler(async (req, res) => {
  const tokenHash = hashToken(req.token);
  const expiresAt = getTokenExpiryDate(req.tokenDecoded);

  await userModel.revokeToken({
    tokenHash,
    userId: req.user.id,
    expiresAt,
  });

  return sendSuccess(res, 200, 'Signed out successfully.');
});

const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, 'Authenticated user retrieved.', { user: req.user });
});

module.exports = {
  register,
  login,
  logout,
  getMe,
};
