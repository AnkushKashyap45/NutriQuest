const { pool } = require('../config/db');
const { recalculateUserProgress } = require('./progressModel');

function formatQuiz(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    difficultyLevel: row.difficulty_level,
    categoryId: row.category_id,
    categoryName: row.category_name || null,
    questionCount: Number(row.question_count ?? 0),
    createdAt: row.created_at,
  };
}

function buildOptionsList(row) {
  const options = [
    { key: 'A', text: row.option_a },
    { key: 'B', text: row.option_b },
    { key: 'C', text: row.option_c },
  ];
  if (row.option_d !== null && row.option_d !== undefined && row.option_d !== '') {
    options.push({ key: 'D', text: row.option_d });
  }
  return options;
}

/**
 * Public question shape intentionally excludes correct_option and explanation
 * so answers are never leaked prior to server-side submission.
 */
function formatPublicQuestion(row) {
  return {
    id: row.id,
    quizId: row.quiz_id,
    categoryId: row.category_id,
    foodCategory: row.food_category,
    difficultyLevel: row.difficulty_level,
    questionText: row.question_text,
    options: buildOptionsList(row),
  };
}

async function listQuizzes({ difficulty = '' } = {}) {
  const conditions = [];
  const params = [];

  if (difficulty) {
    conditions.push('q.difficulty_level = ?');
    params.push(difficulty);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const [rows] = await pool.query(
    `SELECT q.id, q.title, q.description, q.difficulty_level, q.category_id,
            c.name AS category_name, COUNT(qq.id) AS question_count, q.created_at
     FROM quizzes q
     LEFT JOIN food_categories c ON c.id = q.category_id
     LEFT JOIN quiz_questions qq ON qq.quiz_id = q.id
     ${whereClause}
     GROUP BY q.id
     ORDER BY FIELD(q.difficulty_level, 'easy', 'medium', 'hard'), q.id ASC`,
    params,
  );

  return rows.map(formatQuiz);
}

async function getQuizById(quizId) {
  const [rows] = await pool.query(
    `SELECT q.id, q.title, q.description, q.difficulty_level, q.category_id,
            c.name AS category_name, COUNT(qq.id) AS question_count, q.created_at
     FROM quizzes q
     LEFT JOIN food_categories c ON c.id = q.category_id
     LEFT JOIN quiz_questions qq ON qq.quiz_id = q.id
     WHERE q.id = ?
     GROUP BY q.id
     LIMIT 1`,
    [quizId],
  );
  return formatQuiz(rows[0]);
}

async function getPublicQuizQuestions(quizId) {
  const [rows] = await pool.query(
    `SELECT id, quiz_id, category_id, food_category, difficulty_level,
            question_text, option_a, option_b, option_c, option_d
     FROM quiz_questions
     WHERE quiz_id = ?
     ORDER BY id ASC`,
    [quizId],
  );
  return rows.map(formatPublicQuestion);
}

async function getGradingQuizQuestions(quizId, connection = pool) {
  const [rows] = await connection.query(
    `SELECT id, quiz_id, food_category, difficulty_level, question_text,
            option_a, option_b, option_c, option_d, correct_option, explanation
     FROM quiz_questions
     WHERE quiz_id = ?
     ORDER BY id ASC`,
    [quizId],
  );
  return rows;
}

async function saveAttemptAndResponses({ userId, quizId, score, totalQuestions, percentage, gradedResponses }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [attemptResult] = await connection.query(
      `INSERT INTO quiz_attempts (user_id, quiz_id, score, total_questions, percentage)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, quizId, score, totalQuestions, percentage],
    );

    const attemptId = attemptResult.insertId;

    const responseValues = gradedResponses.map((item) => [
      attemptId,
      item.questionId,
      item.selectedOption,
      item.isCorrect ? 1 : 0,
    ]);

    await connection.query(
      `INSERT INTO quiz_responses (attempt_id, question_id, selected_option, is_correct)
       VALUES ?`,
      [responseValues],
    );

    const progress = await recalculateUserProgress(userId, connection);
    await connection.commit();

    return {
      attemptId,
      progress,
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function getUserQuizHistory(userId) {
  const [rows] = await pool.query(
    `SELECT a.id AS attempt_id, a.quiz_id, q.title AS quiz_title, q.difficulty_level,
            a.score, a.total_questions, a.percentage, a.completed_at
     FROM quiz_attempts a
     INNER JOIN quizzes q ON q.id = a.quiz_id
     WHERE a.user_id = ?
     ORDER BY a.completed_at DESC, a.id DESC`,
    [userId],
  );

  return rows.map((row) => ({
    attemptId: row.attempt_id,
    quizId: row.quiz_id,
    quizTitle: row.quiz_title,
    difficultyLevel: row.difficulty_level,
    score: row.score,
    totalQuestions: row.total_questions,
    percentage: Number(row.percentage),
    completedAt: row.completed_at,
  }));
}

async function getAttemptResultById(attemptId) {
  const [attemptRows] = await pool.query(
    `SELECT a.id AS attempt_id, a.user_id, a.quiz_id, q.title AS quiz_title, q.difficulty_level,
            a.score, a.total_questions, a.percentage, a.completed_at
     FROM quiz_attempts a
     INNER JOIN quizzes q ON q.id = a.quiz_id
     WHERE a.id = ?
     LIMIT 1`,
    [attemptId],
  );

  const attempt = attemptRows[0];
  if (!attempt) return null;

  const [responseRows] = await pool.query(
    `SELECT r.question_id, r.selected_option, r.is_correct,
            qq.question_text, qq.food_category, qq.option_a, qq.option_b, qq.option_c, qq.option_d,
            qq.correct_option, qq.explanation
     FROM quiz_responses r
     INNER JOIN quiz_questions qq ON qq.id = r.question_id
     WHERE r.attempt_id = ?
     ORDER BY qq.id ASC`,
    [attemptId],
  );

  return {
    attemptId: attempt.attempt_id,
    userId: attempt.user_id,
    quizId: attempt.quiz_id,
    quizTitle: attempt.quiz_title,
    difficultyLevel: attempt.difficulty_level,
    score: attempt.score,
    totalQuestions: attempt.total_questions,
    percentage: Number(attempt.percentage),
    completedAt: attempt.completed_at,
    results: responseRows.map((row) => ({
      questionId: row.question_id,
      questionText: row.question_text,
      foodCategory: row.food_category,
      options: buildOptionsList(row),
      selectedOption: row.selected_option,
      correctOption: row.correct_option,
      isCorrect: Boolean(row.is_correct),
      explanation: row.explanation,
    })),
  };
}

module.exports = {
  buildOptionsList,
  listQuizzes,
  getQuizById,
  getPublicQuizQuestions,
  getGradingQuizQuestions,
  saveAttemptAndResponses,
  getUserQuizHistory,
  getAttemptResultById,
};
