const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const { sanitizeText, parsePositiveInt } = require('../utils/validators');
const quizModel = require('../models/quizModel');

const ALLOWED_DIFFICULTIES = new Set(['easy', 'medium', 'hard']);
const ALLOWED_OPTIONS = new Set(['A', 'B', 'C', 'D']);

function buildFeedbackMessage(score, total) {
  const ratio = total > 0 ? score / total : 0;
  if (ratio === 1) return 'Amazing! You got every single answer right—you are a nutrition star!';
  if (ratio >= 0.7) return 'Great job! You know lots of smart ways to fuel your body.';
  if (ratio >= 0.4) return 'Nice effort! Check the explanations below to boost your nutrition superpowers.';
  return 'Good try! Read the food tips below and play again to beat your score.';
}

const listQuizzes = asyncHandler(async (req, res) => {
  const difficulty = sanitizeText(req.query.difficulty).toLowerCase();
  if (difficulty && !ALLOWED_DIFFICULTIES.has(difficulty)) {
    throw new AppError('Invalid difficulty filter. Use easy, medium, or hard.', 400);
  }

  const quizzes = await quizModel.listQuizzes({ difficulty });
  return sendSuccess(res, 200, 'Quizzes retrieved.', {
    quizzes,
    total: quizzes.length,
  });
});

const getQuizById = asyncHandler(async (req, res) => {
  const quizId = parsePositiveInt(req.params.id);
  if (!quizId) {
    throw new AppError('Invalid quiz ID.', 400);
  }

  const quiz = await quizModel.getQuizById(quizId);
  if (!quiz) {
    throw new AppError('Quiz not found.', 404);
  }

  return sendSuccess(res, 200, 'Quiz details retrieved.', { quiz });
});

const getQuizQuestions = asyncHandler(async (req, res) => {
  const quizId = parsePositiveInt(req.params.id);
  if (!quizId) {
    throw new AppError('Invalid quiz ID.', 400);
  }

  const quiz = await quizModel.getQuizById(quizId);
  if (!quiz) {
    throw new AppError('Quiz not found.', 404);
  }

  const questions = await quizModel.getPublicQuizQuestions(quizId);
  return sendSuccess(res, 200, 'Quiz questions retrieved.', {
    quiz,
    questions,
    total: questions.length,
  });
});

const submitQuiz = asyncHandler(async (req, res) => {
  const quizId = parsePositiveInt(req.params.id);
  if (!quizId) {
    throw new AppError('Invalid quiz ID.', 400);
  }

  const quiz = await quizModel.getQuizById(quizId);
  if (!quiz) {
    throw new AppError('Quiz not found.', 404);
  }

  const questions = await quizModel.getGradingQuizQuestions(quizId);
  if (questions.length === 0) {
    throw new AppError('This quiz does not have any questions yet.', 400);
  }

  const rawAnswers = req.body?.answers;
  if (!Array.isArray(rawAnswers) || rawAnswers.length === 0) {
    throw new AppError('Please submit an answers array for this quiz.', 400);
  }

  const questionMap = new Map(questions.map((q) => [q.id, q]));
  const submittedMap = new Map();

  for (const item of rawAnswers) {
    if (!item || typeof item !== 'object') {
      throw new AppError('Each submitted answer must be an object with questionId and selectedOption.', 400);
    }

    const questionId = parsePositiveInt(item.questionId);
    if (!questionId || !questionMap.has(questionId)) {
      throw new AppError('One or more submitted question IDs do not belong to this quiz.', 400);
    }

    if (submittedMap.has(questionId)) {
      throw new AppError('Duplicate answer submitted for the same question.', 400);
    }

    const selectedOption = sanitizeText(item.selectedOption).toUpperCase();
    if (!ALLOWED_OPTIONS.has(selectedOption)) {
      throw new AppError('Selected option must be A, B, C, or D.', 400);
    }

    const targetQuestion = questionMap.get(questionId);
    if (selectedOption === 'D' && !targetQuestion.option_d) {
      throw new AppError(`Option D is not available for question ${questionId}.`, 400);
    }

    submittedMap.set(questionId, selectedOption);
  }

  if (submittedMap.size !== questions.length) {
    throw new AppError(
      `Please answer all ${questions.length} questions before submitting (${submittedMap.size} answered).`,
      400,
    );
  }

  let score = 0;
  const gradedResponses = [];
  const results = [];

  for (const question of questions) {
    const selectedOption = submittedMap.get(question.id);
    const isCorrect = selectedOption === question.correct_option;
    if (isCorrect) score += 1;

    const options = quizModel.buildOptionsList(question);

    gradedResponses.push({
      questionId: question.id,
      selectedOption,
      isCorrect,
    });

    results.push({
      questionId: question.id,
      questionText: question.question_text,
      foodCategory: question.food_category,
      options,
      selectedOption,
      correctOption: question.correct_option,
      isCorrect,
      explanation: question.explanation,
    });
  }

  const totalQuestions = questions.length;
  const percentage = Number(((score / totalQuestions) * 100).toFixed(2));

  const { attemptId, progress } = await quizModel.saveAttemptAndResponses({
    userId: req.user.id,
    quizId,
    score,
    totalQuestions,
    percentage,
    gradedResponses,
  });

  return sendSuccess(res, 201, 'Quiz submitted and graded successfully.', {
    attempt: {
      attemptId,
      quizId,
      quizTitle: quiz.title,
      difficultyLevel: quiz.difficultyLevel,
      score,
      totalQuestions,
      percentage,
      feedbackMessage: buildFeedbackMessage(score, totalQuestions),
      results,
    },
    progress,
  });
});

const getQuizHistory = asyncHandler(async (req, res) => {
  const attempts = await quizModel.getUserQuizHistory(req.user.id);
  return sendSuccess(res, 200, 'Quiz attempt history retrieved.', {
    attempts,
    total: attempts.length,
  });
});

const getAttemptResult = asyncHandler(async (req, res) => {
  const attemptId = parsePositiveInt(req.params.attemptId);
  if (!attemptId) {
    throw new AppError('Invalid attempt ID.', 400);
  }

  const attempt = await quizModel.getAttemptResultById(attemptId);
  if (!attempt) {
    throw new AppError('Quiz attempt not found.', 404);
  }

  if (attempt.userId !== req.user.id && req.user.role !== 'admin') {
    throw new AppError('You do not have permission to view another explorer\'s quiz attempt.', 403);
  }

  return sendSuccess(res, 200, 'Quiz attempt result retrieved.', { attempt });
});

module.exports = {
  listQuizzes,
  getQuizById,
  getQuizQuestions,
  submitQuiz,
  getQuizHistory,
  getAttemptResult,
};
