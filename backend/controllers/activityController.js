const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const { parsePositiveInt } = require('../utils/validators');
const activityModel = require('../models/activityModel');

const listActivities = asyncHandler(async (req, res) => {
  let categoryId = null;
  if (req.query.categoryId !== undefined && req.query.categoryId !== '') {
    categoryId = parsePositiveInt(req.query.categoryId);
    if (!categoryId) {
      throw new AppError('Invalid categoryId query parameter.', 400);
    }
  }

  const activities = await activityModel.getAllActivities({ categoryId });
  return sendSuccess(res, 200, 'Educational activities retrieved.', {
    activities,
    total: activities.length,
  });
});

const getActivityById = asyncHandler(async (req, res) => {
  const activityId = parsePositiveInt(req.params.id);
  if (!activityId) {
    throw new AppError('Invalid activity ID.', 400);
  }

  const activity = await activityModel.getActivityById(activityId);
  if (!activity) {
    throw new AppError('Educational activity not found.', 404);
  }

  return sendSuccess(res, 200, 'Educational activity retrieved.', { activity });
});

module.exports = {
  listActivities,
  getActivityById,
};
