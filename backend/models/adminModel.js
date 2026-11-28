const { pool } = require('../config/db');
const foodModel = require('./foodModel');

function buildUpdateSet(fieldMapping, updates) {
  const assignments = [];
  const params = [];

  for (const [key, column] of Object.entries(fieldMapping)) {
    if (updates[key] !== undefined) {
      assignments.push(`${column} = ?`);
      params.push(updates[key]);
    }
  }

  return { assignments, params };
}

async function getOverviewMetrics() {
  const [[counts]] = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM users WHERE role = 'child') AS total_students,
       (SELECT COUNT(*) FROM users WHERE role = 'admin') AS total_admins,
       (SELECT COUNT(*) FROM food_categories) AS total_categories,
       (SELECT COUNT(*) FROM food_items) AS total_foods,
       (SELECT COUNT(*) FROM quizzes) AS total_quizzes,
       (SELECT COUNT(*) FROM quiz_questions) AS total_questions,
       (SELECT COUNT(*) FROM educational_activities) AS total_activities,
       (SELECT COUNT(*) FROM quiz_attempts) AS total_attempts,
       (SELECT COUNT(*) FROM activity_completions) AS total_activity_completions,
       (SELECT COALESCE(AVG(percentage), 0) FROM quiz_attempts) AS avg_quiz_score`,
  );

  return {
    totalStudents: Number(counts.total_students || 0),
    totalAdmins: Number(counts.total_admins || 0),
    totalCategories: Number(counts.total_categories || 0),
    totalFoods: Number(counts.total_foods || 0),
    totalQuizzes: Number(counts.total_quizzes || 0),
    totalQuestions: Number(counts.total_questions || 0),
    totalActivities: Number(counts.total_activities || 0),
    totalAttempts: Number(counts.total_attempts || 0),
    totalActivityCompletions: Number(counts.total_activity_completions || 0),
    averageQuizScore: Number(Number(counts.avg_quiz_score || 0).toFixed(2)),
  };
}

async function listUsers() {
  const [rows] = await pool.query(
    `SELECT u.id, u.name, u.email, u.role, u.created_at, u.updated_at,
            COALESCE(lp.completed_activities, 0) AS completed_activities,
            COALESCE(lp.completed_quizzes, 0) AS completed_quizzes,
            COALESCE(lp.quiz_performance, 0) AS quiz_performance,
            COALESCE(lp.best_quiz_score, 0) AS best_quiz_score,
            COALESCE(lp.learning_progress, 0) AS learning_progress
     FROM users u
     LEFT JOIN learning_progress lp ON lp.user_id = u.id
     ORDER BY u.created_at DESC, u.id DESC`,
  );

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    progress: {
      completedActivities: Number(row.completed_activities || 0),
      completedQuizzes: Number(row.completed_quizzes || 0),
      quizPerformance: Number(Number(row.quiz_performance || 0).toFixed(2)),
      bestQuizScore: Number(Number(row.best_quiz_score || 0).toFixed(2)),
      learningProgress: Number(Number(row.learning_progress || 0).toFixed(2)),
    },
  }));
}

async function createCategory({ slug, name, description, roleInBody, iconKey, colorTheme, imageUrl }) {
  const [result] = await pool.query(
    `INSERT INTO food_categories (slug, name, description, role_in_body, icon_key, color_theme, image_url)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [slug, name, description, roleInBody, iconKey, colorTheme, imageUrl],
  );
  return foodModel.getCategoryById(result.insertId);
}

async function updateCategory(id, updates) {
  const { assignments, params } = buildUpdateSet(
    {
      slug: 'slug',
      name: 'name',
      description: 'description',
      roleInBody: 'role_in_body',
      iconKey: 'icon_key',
      colorTheme: 'color_theme',
      imageUrl: 'image_url',
    },
    updates,
  );
  if (assignments.length === 0) return foodModel.getCategoryById(id);

  params.push(id);
  await pool.query(`UPDATE food_categories SET ${assignments.join(', ')} WHERE id = ?`, params);
  return foodModel.getCategoryById(id);
}

async function deleteCategory(id) {
  const [result] = await pool.query('DELETE FROM food_categories WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

async function createFood(payload) {
  const [result] = await pool.query(
    `INSERT INTO food_items
       (category_id, name, description, is_healthy_choice, serving_size, calories, protein_g, carbs_g, fiber_g, fat_g, key_vitamins, nutritional_info, image_url)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      payload.categoryId,
      payload.name,
      payload.description,
      payload.isHealthyChoice ? 1 : 0,
      payload.servingSize,
      payload.calories,
      payload.proteinG,
      payload.carbsG,
      payload.fiberG,
      payload.fatG,
      payload.keyVitamins,
      payload.nutritionalInfo,
      payload.imageUrl,
    ],
  );
  return foodModel.getFoodById(result.insertId);
}

async function updateFood(id, updates) {
  const mapped = { ...updates };
  if (mapped.isHealthyChoice !== undefined) {
    mapped.isHealthyChoice = mapped.isHealthyChoice ? 1 : 0;
  }

  const { assignments, params } = buildUpdateSet(
    {
      categoryId: 'category_id',
      name: 'name',
      description: 'description',
      isHealthyChoice: 'is_healthy_choice',
      servingSize: 'serving_size',
      calories: 'calories',
      proteinG: 'protein_g',
      carbsG: 'carbs_g',
      fiberG: 'fiber_g',
      fatG: 'fat_g',
      keyVitamins: 'key_vitamins',
      nutritionalInfo: 'nutritional_info',
      imageUrl: 'image_url',
    },
    mapped,
  );
  if (assignments.length === 0) return foodModel.getFoodById(id);

  params.push(id);
  await pool.query(`UPDATE food_items SET ${assignments.join(', ')} WHERE id = ?`, params);
  return foodModel.getFoodById(id);
}

async function deleteFood(id) {
  const [result] = await pool.query('DELETE FROM food_items WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

function formatAdminQuestion(row) {
  if (!row) return null;
  return {
    id: row.id,
    quizId: row.quiz_id,
    quizTitle: row.quiz_title || null,
    categoryId: row.category_id,
    foodCategory: row.food_category,
    difficultyLevel: row.difficulty_level,
    questionText: row.question_text,
    optionA: row.option_a,
    optionB: row.option_b,
    optionC: row.option_c,
    optionD: row.option_d,
    correctOption: row.correct_option,
    explanation: row.explanation,
    createdAt: row.created_at,
  };
}

async function listQuestions({ quizId = null } = {}) {
  const params = [];
  const whereClause = quizId ? 'WHERE qq.quiz_id = ?' : '';
  if (quizId) params.push(quizId);

  const [rows] = await pool.query(
    `SELECT qq.*, q.title AS quiz_title
     FROM quiz_questions qq
     INNER JOIN quizzes q ON q.id = qq.quiz_id
     ${whereClause}
     ORDER BY qq.quiz_id ASC, qq.id ASC`,
    params,
  );
  return rows.map(formatAdminQuestion);
}

async function getQuestionById(id) {
  const [rows] = await pool.query(
    `SELECT qq.*, q.title AS quiz_title
     FROM quiz_questions qq
     INNER JOIN quizzes q ON q.id = qq.quiz_id
     WHERE qq.id = ?
     LIMIT 1`,
    [id],
  );
  return formatAdminQuestion(rows[0]);
}

async function createQuestion(payload) {
  const [result] = await pool.query(
    `INSERT INTO quiz_questions
       (quiz_id, category_id, food_category, difficulty_level, question_text, option_a, option_b, option_c, option_d, correct_option, explanation)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      payload.quizId,
      payload.categoryId,
      payload.foodCategory,
      payload.difficultyLevel,
      payload.questionText,
      payload.optionA,
      payload.optionB,
      payload.optionC,
      payload.optionD,
      payload.correctOption,
      payload.explanation,
    ],
  );
  return getQuestionById(result.insertId);
}

async function updateQuestion(id, updates) {
  const { assignments, params } = buildUpdateSet(
    {
      quizId: 'quiz_id',
      categoryId: 'category_id',
      foodCategory: 'food_category',
      difficultyLevel: 'difficulty_level',
      questionText: 'question_text',
      optionA: 'option_a',
      optionB: 'option_b',
      optionC: 'option_c',
      optionD: 'option_d',
      correctOption: 'correct_option',
      explanation: 'explanation',
    },
    updates,
  );
  if (assignments.length === 0) return getQuestionById(id);

  params.push(id);
  await pool.query(`UPDATE quiz_questions SET ${assignments.join(', ')} WHERE id = ?`, params);
  return getQuestionById(id);
}

async function deleteQuestion(id) {
  const [result] = await pool.query('DELETE FROM quiz_questions WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

async function listQuizAttempts({ quizId = null, userId = null } = {}) {
  const conditions = [];
  const params = [];

  if (quizId) {
    conditions.push('qa.quiz_id = ?');
    params.push(quizId);
  }
  if (userId) {
    conditions.push('qa.user_id = ?');
    params.push(userId);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const [rows] = await pool.query(
    `SELECT qa.id AS attempt_id, qa.user_id, u.name AS user_name, u.email AS user_email,
            qa.quiz_id, q.title AS quiz_title, q.difficulty_level,
            qa.score, qa.total_questions, qa.percentage, qa.completed_at
     FROM quiz_attempts qa
     INNER JOIN users u ON u.id = qa.user_id
     INNER JOIN quizzes q ON q.id = qa.quiz_id
     ${whereClause}
     ORDER BY qa.completed_at DESC, qa.id DESC`,
    params,
  );

  return rows.map((row) => ({
    attemptId: row.attempt_id,
    userId: row.user_id,
    userName: row.user_name,
    userEmail: row.user_email,
    quizId: row.quiz_id,
    quizTitle: row.quiz_title,
    difficultyLevel: row.difficulty_level,
    score: row.score,
    totalQuestions: row.total_questions,
    percentage: Number(row.percentage),
    completedAt: row.completed_at,
  }));
}

async function getStudentPerformance() {
  const [rows] = await pool.query(
    `SELECT u.id, u.name, u.email, u.created_at,
            COUNT(DISTINCT qa.id) AS total_attempts,
            COUNT(DISTINCT qa.quiz_id) AS completed_quizzes,
            COALESCE(AVG(qa.percentage), 0) AS average_score,
            COALESCE(MAX(qa.percentage), 0) AS best_score,
            COUNT(DISTINCT ac.activity_id) AS completed_activities,
            COALESCE(lp.learning_progress, 0) AS learning_progress,
            MAX(qa.completed_at) AS last_quiz_at
     FROM users u
     LEFT JOIN quiz_attempts qa ON qa.user_id = u.id
     LEFT JOIN activity_completions ac ON ac.user_id = u.id
     LEFT JOIN learning_progress lp ON lp.user_id = u.id
     WHERE u.role = 'child'
     GROUP BY u.id
     ORDER BY learning_progress DESC, average_score DESC, u.id ASC`,
  );

  return rows.map((row) => ({
    userId: row.id,
    name: row.name,
    email: row.email,
    joinedAt: row.created_at,
    totalAttempts: Number(row.total_attempts || 0),
    completedQuizzes: Number(row.completed_quizzes || 0),
    averageScore: Number(Number(row.average_score || 0).toFixed(2)),
    bestScore: Number(Number(row.best_score || 0).toFixed(2)),
    completedActivities: Number(row.completed_activities || 0),
    learningProgress: Number(Number(row.learning_progress || 0).toFixed(2)),
    lastQuizAt: row.last_quiz_at || null,
  }));
}

async function listActivitiesWithCompletions() {
  const [rows] = await pool.query(
    `SELECT a.id, a.title, a.description, a.instructions, a.category_id, a.category,
            a.duration_minutes, a.age_group, a.image_url, a.created_at,
            COUNT(ac.id) AS completion_count
     FROM educational_activities a
     LEFT JOIN activity_completions ac ON ac.activity_id = a.id
     GROUP BY a.id
     ORDER BY a.id ASC`,
  );

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    instructions: row.instructions,
    categoryId: row.category_id,
    category: row.category,
    durationMinutes: row.duration_minutes,
    ageGroup: row.age_group,
    imageUrl: row.image_url,
    completionCount: Number(row.completion_count || 0),
    createdAt: row.created_at,
  }));
}

async function getActivityWithCompletionsById(id) {
  const [rows] = await pool.query(
    `SELECT a.id, a.title, a.description, a.instructions, a.category_id, a.category,
            a.duration_minutes, a.age_group, a.image_url, a.created_at,
            COUNT(ac.id) AS completion_count
     FROM educational_activities a
     LEFT JOIN activity_completions ac ON ac.activity_id = a.id
     WHERE a.id = ?
     GROUP BY a.id
     LIMIT 1`,
    [id],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    instructions: row.instructions,
    categoryId: row.category_id,
    category: row.category,
    durationMinutes: row.duration_minutes,
    ageGroup: row.age_group,
    imageUrl: row.image_url,
    completionCount: Number(row.completion_count || 0),
    createdAt: row.created_at,
  };
}

async function createActivity(payload) {
  const [result] = await pool.query(
    `INSERT INTO educational_activities
       (title, description, instructions, category_id, category, duration_minutes, age_group, image_url)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      payload.title,
      payload.description,
      payload.instructions,
      payload.categoryId,
      payload.category,
      payload.durationMinutes,
      payload.ageGroup,
      payload.imageUrl,
    ],
  );
  return getActivityWithCompletionsById(result.insertId);
}

async function updateActivity(id, updates) {
  const { assignments, params } = buildUpdateSet(
    {
      title: 'title',
      description: 'description',
      instructions: 'instructions',
      categoryId: 'category_id',
      category: 'category',
      durationMinutes: 'duration_minutes',
      ageGroup: 'age_group',
      imageUrl: 'image_url',
    },
    updates,
  );
  if (assignments.length === 0) return getActivityWithCompletionsById(id);

  params.push(id);
  await pool.query(`UPDATE educational_activities SET ${assignments.join(', ')} WHERE id = ?`, params);
  return getActivityWithCompletionsById(id);
}

async function deleteActivity(id) {
  const [result] = await pool.query('DELETE FROM educational_activities WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = {
  getOverviewMetrics,
  listUsers,
  createCategory,
  updateCategory,
  deleteCategory,
  createFood,
  updateFood,
  deleteFood,
  listQuestions,
  getQuestionById,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  listQuizAttempts,
  getStudentPerformance,
  listActivitiesWithCompletions,
  getActivityWithCompletionsById,
  createActivity,
  updateActivity,
  deleteActivity,
};
