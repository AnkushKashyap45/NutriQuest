const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const { sanitizeText, parsePositiveInt } = require('../utils/validators');
const adminModel = require('../models/adminModel');
const foodModel = require('../models/foodModel');
const quizModel = require('../models/quizModel');

const ALLOWED_OPTIONS = new Set(['A', 'B', 'C', 'D']);
const ALLOWED_DIFFICULTIES = new Set(['easy', 'medium', 'hard']);
const ALLOWED_ICON_KEYS = new Set(['apple', 'leaf', 'grain', 'protein', 'milk', 'spark']);

function requireId(raw, label) {
  const id = parsePositiveInt(raw);
  if (!id) {
    throw new AppError(`Invalid ${label} ID.`, 400);
  }
  return id;
}

function toSlug(value) {
  return sanitizeText(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseOptionalNonNegativeNumber(value, fieldName) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    throw new AppError(`${fieldName} must be a non-negative number.`, 400);
  }
  return Number(num.toFixed(1));
}

function parseOptionalImageUrl(value) {
  if (value === undefined) return undefined;
  const cleaned = sanitizeText(value);
  return cleaned || null;
}

const getOverview = asyncHandler(async (_req, res) => {
  const overview = await adminModel.getOverviewMetrics();
  return sendSuccess(res, 200, 'Admin overview metrics retrieved.', { overview });
});

const listUsers = asyncHandler(async (_req, res) => {
  const users = await adminModel.listUsers();
  return sendSuccess(res, 200, 'Registered users retrieved.', {
    users,
    total: users.length,
  });
});

// --- Food Categories CRUD ---

const createCategory = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const name = sanitizeText(body.name);
  const description = sanitizeText(body.description);
  const roleInBody = sanitizeText(body.roleInBody);
  const slug = toSlug(body.slug || name);
  const iconKey = sanitizeText(body.iconKey || 'leaf');
  const colorTheme = sanitizeText(body.colorTheme || 'bg-[#e5f5d5] text-[#31743a]');
  const imageUrl = parseOptionalImageUrl(body.imageUrl) ?? null;

  if (!name || !description || !roleInBody || !slug) {
    throw new AppError('Category name, description, and roleInBody are required.', 400);
  }
  if (!ALLOWED_ICON_KEYS.has(iconKey)) {
    throw new AppError('Invalid iconKey. Allowed: apple, leaf, grain, protein, milk, spark.', 400);
  }

  const category = await adminModel.createCategory({
    slug,
    name,
    description,
    roleInBody,
    iconKey,
    colorTheme,
    imageUrl,
  });
  return sendSuccess(res, 201, 'Food category created successfully.', { category });
});

const updateCategory = asyncHandler(async (req, res) => {
  const id = requireId(req.params.id, 'category');
  const existing = await foodModel.getCategoryById(id);
  if (!existing) {
    throw new AppError('Food category not found.', 404);
  }

  const body = req.body || {};
  const updates = {};

  if (body.name !== undefined) {
    const name = sanitizeText(body.name);
    if (!name) throw new AppError('Category name cannot be empty.', 400);
    updates.name = name;
  }
  if (body.slug !== undefined) {
    const slug = toSlug(body.slug);
    if (!slug) throw new AppError('Category slug cannot be empty.', 400);
    updates.slug = slug;
  }
  if (body.description !== undefined) {
    const description = sanitizeText(body.description);
    if (!description) throw new AppError('Category description cannot be empty.', 400);
    updates.description = description;
  }
  if (body.roleInBody !== undefined) {
    const roleInBody = sanitizeText(body.roleInBody);
    if (!roleInBody) throw new AppError('Category roleInBody cannot be empty.', 400);
    updates.roleInBody = roleInBody;
  }
  if (body.iconKey !== undefined) {
    const iconKey = sanitizeText(body.iconKey);
    if (!ALLOWED_ICON_KEYS.has(iconKey)) {
      throw new AppError('Invalid iconKey. Allowed: apple, leaf, grain, protein, milk, spark.', 400);
    }
    updates.iconKey = iconKey;
  }
  if (body.colorTheme !== undefined) {
    const colorTheme = sanitizeText(body.colorTheme);
    if (!colorTheme) throw new AppError('colorTheme cannot be empty.', 400);
    updates.colorTheme = colorTheme;
  }
  if (body.imageUrl !== undefined) {
    updates.imageUrl = parseOptionalImageUrl(body.imageUrl);
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('Provide at least one category field to update.', 400);
  }

  const category = await adminModel.updateCategory(id, updates);
  return sendSuccess(res, 200, 'Food category updated successfully.', { category });
});

const deleteCategory = asyncHandler(async (req, res) => {
  const id = requireId(req.params.id, 'category');
  const existing = await foodModel.getCategoryById(id);
  if (!existing) {
    throw new AppError('Food category not found.', 404);
  }
  if (existing.foodCount > 0) {
    throw new AppError('Cannot delete a food category while it still contains food items.', 409);
  }

  await adminModel.deleteCategory(id);
  return sendSuccess(res, 200, 'Food category deleted successfully.');
});

// --- Food Items CRUD ---

const createFood = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const categoryId = requireId(body.categoryId, 'category');
  const category = await foodModel.getCategoryById(categoryId);
  if (!category) {
    throw new AppError('Selected food category does not exist.', 404);
  }

  const name = sanitizeText(body.name);
  const description = sanitizeText(body.description);
  if (!name || !description) {
    throw new AppError('Food name and description are required.', 400);
  }

  const food = await adminModel.createFood({
    categoryId,
    name,
    description,
    isHealthyChoice: body.isHealthyChoice !== undefined ? Boolean(body.isHealthyChoice) : true,
    servingSize: sanitizeText(body.servingSize) || null,
    calories: parseOptionalNonNegativeNumber(body.calories, 'calories') ?? null,
    proteinG: parseOptionalNonNegativeNumber(body.proteinG, 'proteinG') ?? null,
    carbsG: parseOptionalNonNegativeNumber(body.carbsG, 'carbsG') ?? null,
    fiberG: parseOptionalNonNegativeNumber(body.fiberG, 'fiberG') ?? null,
    fatG: parseOptionalNonNegativeNumber(body.fatG, 'fatG') ?? null,
    keyVitamins: sanitizeText(body.keyVitamins) || null,
    nutritionalInfo: sanitizeText(body.nutritionalInfo) || null,
    imageUrl: parseOptionalImageUrl(body.imageUrl) ?? null,
  });

  return sendSuccess(res, 201, 'Food item created successfully.', { food });
});

const updateFood = asyncHandler(async (req, res) => {
  const id = requireId(req.params.id, 'food');
  const existing = await foodModel.getFoodById(id);
  if (!existing) {
    throw new AppError('Food item not found.', 404);
  }

  const body = req.body || {};
  const updates = {};

  if (body.categoryId !== undefined) {
    const categoryId = requireId(body.categoryId, 'category');
    const category = await foodModel.getCategoryById(categoryId);
    if (!category) throw new AppError('Selected food category does not exist.', 404);
    updates.categoryId = categoryId;
  }
  if (body.name !== undefined) {
    const name = sanitizeText(body.name);
    if (!name) throw new AppError('Food name cannot be empty.', 400);
    updates.name = name;
  }
  if (body.description !== undefined) {
    const description = sanitizeText(body.description);
    if (!description) throw new AppError('Food description cannot be empty.', 400);
    updates.description = description;
  }
  if (body.isHealthyChoice !== undefined) {
    updates.isHealthyChoice = Boolean(body.isHealthyChoice);
  }
  if (body.servingSize !== undefined) updates.servingSize = sanitizeText(body.servingSize) || null;
  if (body.calories !== undefined) updates.calories = parseOptionalNonNegativeNumber(body.calories, 'calories');
  if (body.proteinG !== undefined) updates.proteinG = parseOptionalNonNegativeNumber(body.proteinG, 'proteinG');
  if (body.carbsG !== undefined) updates.carbsG = parseOptionalNonNegativeNumber(body.carbsG, 'carbsG');
  if (body.fiberG !== undefined) updates.fiberG = parseOptionalNonNegativeNumber(body.fiberG, 'fiberG');
  if (body.fatG !== undefined) updates.fatG = parseOptionalNonNegativeNumber(body.fatG, 'fatG');
  if (body.keyVitamins !== undefined) updates.keyVitamins = sanitizeText(body.keyVitamins) || null;
  if (body.nutritionalInfo !== undefined) updates.nutritionalInfo = sanitizeText(body.nutritionalInfo) || null;
  if (body.imageUrl !== undefined) updates.imageUrl = parseOptionalImageUrl(body.imageUrl);

  if (Object.keys(updates).length === 0) {
    throw new AppError('Provide at least one food item field to update.', 400);
  }

  const food = await adminModel.updateFood(id, updates);
  return sendSuccess(res, 200, 'Food item updated successfully.', { food });
});

const deleteFood = asyncHandler(async (req, res) => {
  const id = requireId(req.params.id, 'food');
  const deleted = await adminModel.deleteFood(id);
  if (!deleted) {
    throw new AppError('Food item not found.', 404);
  }
  return sendSuccess(res, 200, 'Food item deleted successfully.');
});

// --- Quiz Questions CRUD ---

const listQuestions = asyncHandler(async (req, res) => {
  let quizId = null;
  if (req.query.quizId !== undefined && req.query.quizId !== '') {
    quizId = requireId(req.query.quizId, 'quiz');
  }
  const questions = await adminModel.listQuestions({ quizId });
  return sendSuccess(res, 200, 'Quiz questions retrieved.', {
    questions,
    total: questions.length,
  });
});

const createQuestion = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const quizId = requireId(body.quizId, 'quiz');
  const quiz = await quizModel.getQuizById(quizId);
  if (!quiz) {
    throw new AppError('Target quiz does not exist.', 404);
  }

  let categoryId = null;
  if (body.categoryId !== undefined && body.categoryId !== null && body.categoryId !== '') {
    categoryId = requireId(body.categoryId, 'category');
    const category = await foodModel.getCategoryById(categoryId);
    if (!category) throw new AppError('Food category does not exist.', 404);
  }

  const questionText = sanitizeText(body.questionText);
  const optionA = sanitizeText(body.optionA);
  const optionB = sanitizeText(body.optionB);
  const optionC = sanitizeText(body.optionC);
  const optionD = sanitizeText(body.optionD) || null;
  const correctOption = sanitizeText(body.correctOption).toUpperCase();
  const explanation = sanitizeText(body.explanation);
  const foodCategory = sanitizeText(body.foodCategory || 'Balanced Diet');
  const difficultyLevel = sanitizeText(body.difficultyLevel || quiz.difficultyLevel).toLowerCase();

  if (!questionText || !optionA || !optionB || !optionC || !explanation) {
    throw new AppError('questionText, optionA, optionB, optionC, and explanation are required.', 400);
  }
  if (!ALLOWED_OPTIONS.has(correctOption)) {
    throw new AppError('correctOption must be A, B, C, or D.', 400);
  }
  if (correctOption === 'D' && !optionD) {
    throw new AppError('optionD cannot be empty when correctOption is D.', 400);
  }
  if (!ALLOWED_DIFFICULTIES.has(difficultyLevel)) {
    throw new AppError('difficultyLevel must be easy, medium, or hard.', 400);
  }

  const question = await adminModel.createQuestion({
    quizId,
    categoryId,
    foodCategory,
    difficultyLevel,
    questionText,
    optionA,
    optionB,
    optionC,
    optionD,
    correctOption,
    explanation,
  });

  return sendSuccess(res, 201, 'Quiz question created successfully.', { question });
});

const updateQuestion = asyncHandler(async (req, res) => {
  const id = requireId(req.params.id, 'question');
  const existing = await adminModel.getQuestionById(id);
  if (!existing) {
    throw new AppError('Quiz question not found.', 404);
  }

  const body = req.body || {};
  const updates = {};

  if (body.quizId !== undefined) {
    const quizId = requireId(body.quizId, 'quiz');
    const quiz = await quizModel.getQuizById(quizId);
    if (!quiz) throw new AppError('Target quiz does not exist.', 404);
    updates.quizId = quizId;
  }
  if (body.categoryId !== undefined) {
    if (body.categoryId === null || body.categoryId === '') {
      updates.categoryId = null;
    } else {
      const categoryId = requireId(body.categoryId, 'category');
      const category = await foodModel.getCategoryById(categoryId);
      if (!category) throw new AppError('Food category does not exist.', 404);
      updates.categoryId = categoryId;
    }
  }
  if (body.foodCategory !== undefined) {
    const foodCategory = sanitizeText(body.foodCategory);
    if (!foodCategory) throw new AppError('foodCategory cannot be empty.', 400);
    updates.foodCategory = foodCategory;
  }
  if (body.difficultyLevel !== undefined) {
    const difficultyLevel = sanitizeText(body.difficultyLevel).toLowerCase();
    if (!ALLOWED_DIFFICULTIES.has(difficultyLevel)) {
      throw new AppError('difficultyLevel must be easy, medium, or hard.', 400);
    }
    updates.difficultyLevel = difficultyLevel;
  }
  if (body.questionText !== undefined) {
    const questionText = sanitizeText(body.questionText);
    if (!questionText) throw new AppError('questionText cannot be empty.', 400);
    updates.questionText = questionText;
  }
  if (body.optionA !== undefined) {
    const optionA = sanitizeText(body.optionA);
    if (!optionA) throw new AppError('optionA cannot be empty.', 400);
    updates.optionA = optionA;
  }
  if (body.optionB !== undefined) {
    const optionB = sanitizeText(body.optionB);
    if (!optionB) throw new AppError('optionB cannot be empty.', 400);
    updates.optionB = optionB;
  }
  if (body.optionC !== undefined) {
    const optionC = sanitizeText(body.optionC);
    if (!optionC) throw new AppError('optionC cannot be empty.', 400);
    updates.optionC = optionC;
  }
  if (body.optionD !== undefined) {
    updates.optionD = sanitizeText(body.optionD) || null;
  }
  if (body.correctOption !== undefined) {
    const correctOption = sanitizeText(body.correctOption).toUpperCase();
    if (!ALLOWED_OPTIONS.has(correctOption)) {
      throw new AppError('correctOption must be A, B, C, or D.', 400);
    }
    updates.correctOption = correctOption;
  }
  if (body.explanation !== undefined) {
    const explanation = sanitizeText(body.explanation);
    if (!explanation) throw new AppError('explanation cannot be empty.', 400);
    updates.explanation = explanation;
  }

  const effectiveOptionD = updates.optionD !== undefined ? updates.optionD : existing.optionD;
  const effectiveCorrect = updates.correctOption !== undefined ? updates.correctOption : existing.correctOption;
  if (effectiveCorrect === 'D' && !effectiveOptionD) {
    throw new AppError('optionD cannot be empty when correctOption is D.', 400);
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('Provide at least one quiz question field to update.', 400);
  }

  const question = await adminModel.updateQuestion(id, updates);
  return sendSuccess(res, 200, 'Quiz question updated successfully.', { question });
});

const deleteQuestion = asyncHandler(async (req, res) => {
  const id = requireId(req.params.id, 'question');
  const deleted = await adminModel.deleteQuestion(id);
  if (!deleted) {
    throw new AppError('Quiz question not found.', 404);
  }
  return sendSuccess(res, 200, 'Quiz question deleted successfully.');
});

// --- Attempts, Performance & Educational Activities ---

const listAttempts = asyncHandler(async (req, res) => {
  const quizId = req.query.quizId ? requireId(req.query.quizId, 'quiz') : null;
  const userId = req.query.userId ? requireId(req.query.userId, 'user') : null;
  const attempts = await adminModel.listQuizAttempts({ quizId, userId });
  return sendSuccess(res, 200, 'Quiz attempts retrieved.', {
    attempts,
    total: attempts.length,
  });
});

const getStudentPerformance = asyncHandler(async (_req, res) => {
  const students = await adminModel.getStudentPerformance();
  return sendSuccess(res, 200, 'Student performance retrieved.', {
    students,
    total: students.length,
  });
});

const listActivities = asyncHandler(async (_req, res) => {
  const activities = await adminModel.listActivitiesWithCompletions();
  return sendSuccess(res, 200, 'Educational activities retrieved.', {
    activities,
    total: activities.length,
  });
});

const createActivity = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const title = sanitizeText(body.title);
  const description = sanitizeText(body.description);
  const instructions = sanitizeText(body.instructions);
  const category = sanitizeText(body.category || 'Balanced Diets');
  const ageGroup = sanitizeText(body.ageGroup || 'Ages 7-12');
  const imageUrl = parseOptionalImageUrl(body.imageUrl) ?? null;

  let durationMinutes = 20;
  if (body.durationMinutes !== undefined) {
    durationMinutes = requireId(body.durationMinutes, 'durationMinutes');
  }

  let categoryId = null;
  if (body.categoryId !== undefined && body.categoryId !== null && body.categoryId !== '') {
    categoryId = requireId(body.categoryId, 'category');
    const foundCategory = await foodModel.getCategoryById(categoryId);
    if (!foundCategory) throw new AppError('Food category does not exist.', 404);
  }

  if (!title || !description || !instructions) {
    throw new AppError('Activity title, description, and instructions are required.', 400);
  }

  const activity = await adminModel.createActivity({
    title,
    description,
    instructions,
    categoryId,
    category,
    durationMinutes,
    ageGroup,
    imageUrl,
  });
  return sendSuccess(res, 201, 'Educational activity created successfully.', { activity });
});

const updateActivity = asyncHandler(async (req, res) => {
  const id = requireId(req.params.id, 'activity');
  const existing = await adminModel.getActivityWithCompletionsById(id);
  if (!existing) {
    throw new AppError('Educational activity not found.', 404);
  }

  const body = req.body || {};
  const updates = {};

  if (body.title !== undefined) {
    const title = sanitizeText(body.title);
    if (!title) throw new AppError('Activity title cannot be empty.', 400);
    updates.title = title;
  }
  if (body.description !== undefined) {
    const description = sanitizeText(body.description);
    if (!description) throw new AppError('Activity description cannot be empty.', 400);
    updates.description = description;
  }
  if (body.instructions !== undefined) {
    const instructions = sanitizeText(body.instructions);
    if (!instructions) throw new AppError('Activity instructions cannot be empty.', 400);
    updates.instructions = instructions;
  }
  if (body.category !== undefined) {
    const category = sanitizeText(body.category);
    if (!category) throw new AppError('Activity category cannot be empty.', 400);
    updates.category = category;
  }
  if (body.categoryId !== undefined) {
    if (body.categoryId === null || body.categoryId === '') {
      updates.categoryId = null;
    } else {
      const categoryId = requireId(body.categoryId, 'category');
      const foundCategory = await foodModel.getCategoryById(categoryId);
      if (!foundCategory) throw new AppError('Food category does not exist.', 404);
      updates.categoryId = categoryId;
    }
  }
  if (body.durationMinutes !== undefined) {
    updates.durationMinutes = requireId(body.durationMinutes, 'durationMinutes');
  }
  if (body.ageGroup !== undefined) {
    const ageGroup = sanitizeText(body.ageGroup);
    if (!ageGroup) throw new AppError('ageGroup cannot be empty.', 400);
    updates.ageGroup = ageGroup;
  }
  if (body.imageUrl !== undefined) {
    updates.imageUrl = parseOptionalImageUrl(body.imageUrl);
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('Provide at least one activity field to update.', 400);
  }

  const activity = await adminModel.updateActivity(id, updates);
  return sendSuccess(res, 200, 'Educational activity updated successfully.', { activity });
});

const deleteActivity = asyncHandler(async (req, res) => {
  const id = requireId(req.params.id, 'activity');
  const deleted = await adminModel.deleteActivity(id);
  if (!deleted) {
    throw new AppError('Educational activity not found.', 404);
  }
  return sendSuccess(res, 200, 'Educational activity deleted successfully.');
});

module.exports = {
  getOverview,
  listUsers,
  createCategory,
  updateCategory,
  deleteCategory,
  createFood,
  updateFood,
  deleteFood,
  listQuestions,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  listAttempts,
  getStudentPerformance,
  listActivities,
  createActivity,
  updateActivity,
  deleteActivity,
};
