const { pool } = require('../config/db');

/**
 * Recalculates and upserts a user's summary row in learning_progress
 * inside an existing transaction connection (or pool connection).
 */
async function recalculateUserProgress(userId, executor = pool) {
  const [[activityStats]] = await executor.query(
    `SELECT COUNT(*) AS completed_activities
     FROM activity_completions
     WHERE user_id = ?`,
    [userId],
  );

  const [[quizStats]] = await executor.query(
    `SELECT COUNT(DISTINCT quiz_id) AS completed_quizzes,
            COUNT(*) AS total_quiz_attempts,
            COALESCE(AVG(percentage), 0) AS avg_score,
            COALESCE(MAX(percentage), 0) AS best_score
     FROM quiz_attempts
     WHERE user_id = ?`,
    [userId],
  );

  const [[totals]] = await executor.query(
    `SELECT
       (SELECT COUNT(*) FROM quizzes) AS total_quizzes,
       (SELECT COUNT(*) FROM educational_activities) AS total_activities`,
  );

  const completedActivities = Number(activityStats.completed_activities || 0);
  const completedQuizzes = Number(quizStats.completed_quizzes || 0);
  const totalQuizAttempts = Number(quizStats.total_quiz_attempts || 0);
  const totalQuizzes = Number(totals.total_quizzes || 0);
  const totalActivities = Number(totals.total_activities || 0);
  const quizPerformance = Number(Number(quizStats.avg_score || 0).toFixed(2));
  const bestQuizScore = Number(Number(quizStats.best_score || 0).toFixed(2));

  const totalUnits = totalQuizzes + totalActivities;
  const completedUnits = completedQuizzes + completedActivities;
  const learningProgress = totalUnits > 0
    ? Number(Math.min(100, (completedUnits / totalUnits) * 100).toFixed(2))
    : 0;

  await executor.query(
    `INSERT INTO learning_progress
       (user_id, completed_activities, completed_quizzes, quiz_performance, best_quiz_score, learning_progress)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       completed_activities = VALUES(completed_activities),
       completed_quizzes = VALUES(completed_quizzes),
       quiz_performance = VALUES(quiz_performance),
       best_quiz_score = VALUES(best_quiz_score),
       learning_progress = VALUES(learning_progress)`,
    [userId, completedActivities, completedQuizzes, quizPerformance, bestQuizScore, learningProgress],
  );

  const [[progressRow]] = await executor.query(
    `SELECT updated_at FROM learning_progress WHERE user_id = ? LIMIT 1`,
    [userId],
  );

  return {
    userId,
    completedActivities,
    totalActivities,
    completedQuizzes,
    totalQuizzes,
    totalQuizAttempts,
    quizPerformance,
    bestQuizScore,
    learningProgress,
    updatedAt: progressRow ? progressRow.updated_at : new Date(),
  };
}

async function getProgressSummary(userId) {
  return recalculateUserProgress(userId, pool);
}

async function getCompletedActivities(userId) {
  const [rows] = await pool.query(
    `SELECT a.id AS activity_id, a.title, a.category, a.duration_minutes, a.age_group,
            ac.completed_at
     FROM activity_completions ac
     INNER JOIN educational_activities a ON a.id = ac.activity_id
     WHERE ac.user_id = ?
     ORDER BY ac.completed_at DESC, ac.id DESC`,
    [userId],
  );

  return rows.map((row) => ({
    activityId: row.activity_id,
    title: row.title,
    category: row.category,
    durationMinutes: row.duration_minutes,
    ageGroup: row.age_group,
    completedAt: row.completed_at,
  }));
}

async function getQuizBreakdown(userId) {
  const [rows] = await pool.query(
    `SELECT q.id AS quiz_id, q.title, q.difficulty_level,
            COUNT(qa.id) AS attempts_count,
            COALESCE(MAX(qa.percentage), 0) AS best_percentage,
            COALESCE(AVG(qa.percentage), 0) AS average_percentage,
            MAX(qa.completed_at) AS last_attempted_at
     FROM quizzes q
     LEFT JOIN quiz_attempts qa ON qa.quiz_id = q.id AND qa.user_id = ?
     GROUP BY q.id
     ORDER BY FIELD(q.difficulty_level, 'easy', 'medium', 'hard'), q.id ASC`,
    [userId],
  );

  return rows.map((row) => ({
    quizId: row.quiz_id,
    title: row.title,
    difficultyLevel: row.difficulty_level,
    attemptsCount: Number(row.attempts_count || 0),
    completed: Number(row.attempts_count || 0) > 0,
    bestPercentage: Number(Number(row.best_percentage || 0).toFixed(2)),
    averagePercentage: Number(Number(row.average_percentage || 0).toFixed(2)),
    lastAttemptedAt: row.last_attempted_at || null,
  }));
}

async function markActivityCompleted(userId, activityId) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [activityRows] = await connection.query(
      `SELECT id, title, category, duration_minutes, age_group
       FROM educational_activities
       WHERE id = ?
       LIMIT 1`,
      [activityId],
    );

    const activity = activityRows[0];
    if (!activity) {
      await connection.rollback();
      return null;
    }

    const [insertResult] = await connection.query(
      `INSERT IGNORE INTO activity_completions (user_id, activity_id)
       VALUES (?, ?)`,
      [userId, activityId],
    );

    const alreadyCompleted = insertResult.affectedRows === 0;
    const summary = await recalculateUserProgress(userId, connection);

    await connection.commit();
    return {
      activity: {
        id: activity.id,
        title: activity.title,
        category: activity.category,
        durationMinutes: activity.duration_minutes,
        ageGroup: activity.age_group,
      },
      alreadyCompleted,
      summary,
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = {
  recalculateUserProgress,
  getProgressSummary,
  getCompletedActivities,
  getQuizBreakdown,
  markActivityCompleted,
};
