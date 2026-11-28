const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const { parsePositiveInt } = require('../utils/validators');
const progressModel = require('../models/progressModel');
const quizModel = require('../models/quizModel');

function computeMilestones(summary) {
  return [
    {
      id: 'first-quiz',
      title: 'Quiz Starter',
      description: 'Complete your first nutrition quiz.',
      earned: summary.completedQuizzes >= 1,
    },
    {
      id: 'nutrition-star',
      title: 'Nutrition Star',
      description: 'Score 80% or higher on a quiz.',
      earned: summary.bestQuizScore >= 80,
    },
    {
      id: 'camp-explorer',
      title: 'Camp Explorer',
      description: 'Finish at least one Fun + Food Camp activity.',
      earned: summary.completedActivities >= 1,
    },
    {
      id: 'all-quizzes',
      title: 'Quiz Champion',
      description: 'Complete all available quiz levels.',
      earned: summary.totalQuizzes > 0 && summary.completedQuizzes >= summary.totalQuizzes,
    },
    {
      id: 'rainbow-hero',
      title: 'Balanced Plate Hero',
      description: 'Reach 100% learning progress across quizzes and activities.',
      earned: summary.learningProgress >= 100,
    },
  ];
}

const getProgress = asyncHandler(async (req, res) => {
  const [summary, completedActivities, quizBreakdown, recentAttempts] = await Promise.all([
    progressModel.getProgressSummary(req.user.id),
    progressModel.getCompletedActivities(req.user.id),
    progressModel.getQuizBreakdown(req.user.id),
    quizModel.getUserQuizHistory(req.user.id),
  ]);

  return sendSuccess(res, 200, 'Learning progress retrieved.', {
    summary,
    completedActivities,
    completedActivityIds: completedActivities.map((item) => item.activityId),
    quizBreakdown,
    recentAttempts: recentAttempts.slice(0, 10),
    milestones: computeMilestones(summary),
  });
});

const getProgressSummary = asyncHandler(async (req, res) => {
  const summary = await progressModel.getProgressSummary(req.user.id);
  return sendSuccess(res, 200, 'Learning progress summary retrieved.', { summary });
});

const getProgressHistory = asyncHandler(async (req, res) => {
  const [quizAttempts, completedActivities] = await Promise.all([
    quizModel.getUserQuizHistory(req.user.id),
    progressModel.getCompletedActivities(req.user.id),
  ]);

  const timeline = [
    ...quizAttempts.map((attempt) => ({
      type: 'quiz',
      id: attempt.attemptId,
      referenceId: attempt.quizId,
      title: attempt.quizTitle,
      detail: `Scored ${attempt.score}/${attempt.totalQuestions} (${attempt.percentage}%)`,
      timestamp: attempt.completedAt,
    })),
    ...completedActivities.map((activity) => ({
      type: 'activity',
      id: activity.activityId,
      referenceId: activity.activityId,
      title: activity.title,
      detail: `Completed ${activity.category} activity (${activity.durationMinutes} min)`,
      timestamp: activity.completedAt,
    })),
  ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return sendSuccess(res, 200, 'Learning history retrieved.', {
    quizAttempts,
    completedActivities,
    timeline,
  });
});

const completeActivity = asyncHandler(async (req, res) => {
  const activityId = parsePositiveInt(req.params.activityId);
  if (!activityId) {
    throw new AppError('Invalid activity ID.', 400);
  }

  const result = await progressModel.markActivityCompleted(req.user.id, activityId);
  if (!result) {
    throw new AppError('Educational activity not found.', 404);
  }

  const statusCode = result.alreadyCompleted ? 200 : 201;
  const message = result.alreadyCompleted
    ? 'Activity was already marked as completed.'
    : 'Activity completed! Great job exploring healthy choices.';

  return sendSuccess(res, statusCode, message, result);
});

module.exports = {
  getProgress,
  getProgressSummary,
  getProgressHistory,
  completeActivity,
};
