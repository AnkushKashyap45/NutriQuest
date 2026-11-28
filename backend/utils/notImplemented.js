const AppError = require('../utils/AppError');

/**
 * Placeholder controller factory for Phase 2 architecture scaffolding.
 * Replaced incrementally in Phases 4 through 8.
 */
function notImplemented(featureName, phaseLabel) {
  return (_req, _res, next) => {
    next(new AppError(`${featureName} will be implemented in ${phaseLabel}.`, 501));
  };
}

module.exports = {
  notImplemented,
};
