const bcrypt = require('bcryptjs');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const { sanitizeText, isValidEmail, validateName, validatePassword } = require('../utils/validators');
const userModel = require('../models/userModel');

const SALT_ROUNDS = 10;

const getProfile = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, 'User profile retrieved.', { user: req.user });
});

const updateProfile = asyncHandler(async (req, res) => {
  const body = req.body || {};

  if (Object.prototype.hasOwnProperty.call(body, 'role')) {
    throw new AppError('Role changes are not permitted through profile updates.', 403);
  }

  const updates = {};

  if (body.name !== undefined) {
    const nameCheck = validateName(body.name);
    if (!nameCheck.valid) {
      throw new AppError(nameCheck.message, 400);
    }
    updates.name = nameCheck.value;
  }

  if (body.email !== undefined) {
    const normalizedEmail = sanitizeText(body.email).toLowerCase();
    if (!isValidEmail(normalizedEmail)) {
      throw new AppError('Please enter a valid email address.', 400);
    }
    if (await userModel.emailExists(normalizedEmail, req.user.id)) {
      throw new AppError('This email address is already in use by another account.', 409);
    }
    updates.email = normalizedEmail;
  }

  if (body.newPassword !== undefined) {
    if (typeof body.currentPassword !== 'string' || !body.currentPassword) {
      throw new AppError('Current password is required to set a new password.', 400);
    }

    const passwordCheck = validatePassword(body.newPassword);
    if (!passwordCheck.valid) {
      throw new AppError(passwordCheck.message, 400);
    }

    if (body.confirmPassword !== undefined && body.newPassword !== body.confirmPassword) {
      throw new AppError('The new passwords do not match.', 400);
    }

    const userWithPassword = await userModel.findByIdWithPassword(req.user.id);
    if (!userWithPassword) {
      throw new AppError('User account not found.', 404);
    }

    const currentMatches = await bcrypt.compare(body.currentPassword, userWithPassword.password_hash);
    if (!currentMatches) {
      throw new AppError('Current password is incorrect.', 401);
    }

    updates.passwordHash = await bcrypt.hash(passwordCheck.value, SALT_ROUNDS);
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('Provide at least one field to update (name, email, or newPassword).', 400);
  }

  const updatedUser = await userModel.updateUserProfile(req.user.id, updates);
  return sendSuccess(res, 200, 'Profile updated successfully.', { user: updatedUser });
});

module.exports = {
  getProfile,
  updateProfile,
};
