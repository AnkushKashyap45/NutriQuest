const { pool } = require('../config/db');

function formatActivity(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    instructions: row.instructions,
    categoryId: row.category_id,
    category: row.category,
    categorySlug: row.category_slug || null,
    durationMinutes: row.duration_minutes,
    ageGroup: row.age_group,
    imageUrl: row.image_url,
    createdAt: row.created_at,
  };
}

async function getAllActivities({ categoryId = null } = {}) {
  const conditions = [];
  const params = [];

  if (categoryId !== null) {
    conditions.push('a.category_id = ?');
    params.push(categoryId);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const [rows] = await pool.query(
    `SELECT a.id, a.title, a.description, a.instructions, a.category_id, a.category,
            c.slug AS category_slug, a.duration_minutes, a.age_group, a.image_url, a.created_at
     FROM educational_activities a
     LEFT JOIN food_categories c ON c.id = a.category_id
     ${whereClause}
     ORDER BY a.id ASC`,
    params,
  );

  return rows.map(formatActivity);
}

async function getActivityById(id) {
  const [rows] = await pool.query(
    `SELECT a.id, a.title, a.description, a.instructions, a.category_id, a.category,
            c.slug AS category_slug, a.duration_minutes, a.age_group, a.image_url, a.created_at
     FROM educational_activities a
     LEFT JOIN food_categories c ON c.id = a.category_id
     WHERE a.id = ?
     LIMIT 1`,
    [id],
  );
  return formatActivity(rows[0]);
}

module.exports = {
  getAllActivities,
  getActivityById,
};
