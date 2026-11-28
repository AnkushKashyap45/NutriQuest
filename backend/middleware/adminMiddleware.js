const AppError = require('../utils/AppError');

/**
 * Restricts route access to users with the 'admin' role.
 * Must be placed after `authenticate`.
 */
function requireAdmin(req, _res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return next(new AppError('Forbidden. Administrator access is required.', 403));
  }
  return next();
}

module.exports = requireAdmin;
