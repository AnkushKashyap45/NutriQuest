const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function isValidEmail(value) {
  return typeof value === 'string' && value.trim().length <= 150 && EMAIL_REGEX.test(value.trim());
}

function parsePositiveInt(value) {
  const parsed = Number.parseInt(String(value), 10);
  if (!Number.isInteger(parsed) || parsed <= 0 || String(parsed) !== String(value).trim()) {
    return null;
  }
  return parsed;
}

function validateName(name) {
  const cleaned = sanitizeText(name);
  if (cleaned.length < 2 || cleaned.length > 100) {
    return { valid: false, message: 'Name must be between 2 and 100 characters.' };
  }
  return { valid: true, value: cleaned };
}

/**
 * Validates password strength while guarding against bcrypt's 72-byte limit
 * and leading/trailing whitespace mistakes.
 */
function validatePassword(password) {
  if (typeof password !== 'string') {
    return { valid: false, message: 'Password is required.' };
  }
  if (password !== password.trim()) {
    return { valid: false, message: 'Password cannot start or end with spaces.' };
  }
  if (password.length < 8 || password.length > 72) {
    return { valid: false, message: 'Password must be between 8 and 72 characters.' };
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    return {
      valid: false,
      message: 'Password must include at least one uppercase letter, one lowercase letter, and one number.',
    };
  }
  return { valid: true, value: password };
}

module.exports = {
  sanitizeText,
  isValidEmail,
  parsePositiveInt,
  validateName,
  validatePassword,
};
