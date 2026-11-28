const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const { sanitizeText, parsePositiveInt } = require('../utils/validators');
const foodModel = require('../models/foodModel');

function parseHealthyFilter(raw) {
  if (raw === undefined || raw === '') return null;
  const val = String(raw).trim().toLowerCase();
  if (val === 'true' || val === '1') return true;
  if (val === 'false' || val === '0') return false;
  throw new AppError('Invalid healthy filter. Use true or false.', 400);
}

const listCategories = asyncHandler(async (_req, res) => {
  const categories = await foodModel.getAllCategories();
  return sendSuccess(res, 200, 'Food categories retrieved.', {
    categories,
    total: categories.length,
  });
});

const getCategoryById = asyncHandler(async (req, res) => {
  const categoryId = parsePositiveInt(req.params.id);
  if (!categoryId) {
    throw new AppError('Invalid category ID.', 400);
  }

  const category = await foodModel.getCategoryById(categoryId);
  if (!category) {
    throw new AppError('Food category not found.', 404);
  }

  return sendSuccess(res, 200, 'Food category retrieved.', { category });
});

const getFoodsByCategory = asyncHandler(async (req, res) => {
  const categoryId = parsePositiveInt(req.params.id);
  if (!categoryId) {
    throw new AppError('Invalid category ID.', 400);
  }

  const category = await foodModel.getCategoryById(categoryId);
  if (!category) {
    throw new AppError('Food category not found.', 404);
  }

  const search = sanitizeText(req.query.q ?? req.query.search);
  const isHealthyChoice = parseHealthyFilter(req.query.healthy);

  const foods = await foodModel.listFoods({
    categoryId,
    search,
    isHealthyChoice,
  });

  return sendSuccess(res, 200, 'Foods for category retrieved.', {
    category,
    foods,
    total: foods.length,
  });
});

const listFoods = asyncHandler(async (req, res) => {
  const search = sanitizeText(req.query.q ?? req.query.search);
  const categorySlug = sanitizeText(req.query.category);
  const isHealthyChoice = parseHealthyFilter(req.query.healthy);

  let categoryId = null;
  if (req.query.categoryId !== undefined && req.query.categoryId !== '') {
    categoryId = parsePositiveInt(req.query.categoryId);
    if (!categoryId) {
      throw new AppError('Invalid categoryId query parameter.', 400);
    }
  }

  const foods = await foodModel.listFoods({
    search,
    categoryId,
    categorySlug,
    isHealthyChoice,
  });

  return sendSuccess(res, 200, 'Food items retrieved.', {
    foods,
    total: foods.length,
  });
});

const getFoodById = asyncHandler(async (req, res) => {
  const foodId = parsePositiveInt(req.params.id);
  if (!foodId) {
    throw new AppError('Invalid food ID.', 400);
  }

  const food = await foodModel.getFoodById(foodId);
  if (!food) {
    throw new AppError('Food item not found.', 404);
  }

  return sendSuccess(res, 200, 'Food item retrieved.', { food });
});

module.exports = {
  listCategories,
  getCategoryById,
  getFoodsByCategory,
  listFoods,
  getFoodById,
};
