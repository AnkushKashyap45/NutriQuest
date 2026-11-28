const { pool } = require('../config/db');

function formatCategory(row) {
  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    roleInBody: row.role_in_body,
    iconKey: row.icon_key,
    colorTheme: row.color_theme,
    imageUrl: row.image_url,
    foodCount: Number(row.food_count ?? 0),
    createdAt: row.created_at,
  };
}

function toNullableNumber(value) {
  return value === null || value === undefined ? null : Number(value);
}

function formatFood(row) {
  if (!row) return null;
  return {
    id: row.id,
    categoryId: row.category_id,
    categoryName: row.category_name,
    categorySlug: row.category_slug,
    categoryRoleInBody: row.category_role_in_body || null,
    name: row.name,
    description: row.description,
    isHealthyChoice: Boolean(row.is_healthy_choice),
    nutrition: {
      servingSize: row.serving_size,
      calories: toNullableNumber(row.calories),
      proteinG: toNullableNumber(row.protein_g),
      carbsG: toNullableNumber(row.carbs_g),
      fiberG: toNullableNumber(row.fiber_g),
      fatG: toNullableNumber(row.fat_g),
      keyVitamins: row.key_vitamins,
      summary: row.nutritional_info,
    },
    imageUrl: row.image_url,
    createdAt: row.created_at,
  };
}

function escapeLike(value) {
  return value.replace(/[|%\_]/g, (ch) => `|${ch}`);
}

async function getAllCategories() {
  const [rows] = await pool.query(
    `SELECT c.id, c.slug, c.name, c.description, c.role_in_body, c.icon_key, c.color_theme, c.image_url, c.created_at,
            COUNT(f.id) AS food_count
     FROM food_categories c
     LEFT JOIN food_items f ON f.category_id = c.id
     GROUP BY c.id
     ORDER BY c.id ASC`,
  );
  return rows.map(formatCategory);
}

async function getCategoryById(id) {
  const [rows] = await pool.query(
    `SELECT c.id, c.slug, c.name, c.description, c.role_in_body, c.icon_key, c.color_theme, c.image_url, c.created_at,
            COUNT(f.id) AS food_count
     FROM food_categories c
     LEFT JOIN food_items f ON f.category_id = c.id
     WHERE c.id = ?
     GROUP BY c.id
     LIMIT 1`,
    [id],
  );
  return formatCategory(rows[0]);
}

async function listFoods({ search = '', categoryId = null, categorySlug = '', isHealthyChoice = null } = {}) {
  const conditions = [];
  const params = [];

  if (search) {
    const pattern = `%${escapeLike(search)}%`;
    conditions.push(
      "(f.name LIKE ? ESCAPE '|' OR f.description LIKE ? ESCAPE '|' OR COALESCE(f.key_vitamins, '') LIKE ? ESCAPE '|' OR c.name LIKE ? ESCAPE '|')",
    );
    params.push(pattern, pattern, pattern, pattern);
  }

  if (categoryId !== null) {
    conditions.push('f.category_id = ?');
    params.push(categoryId);
  }

  if (categorySlug) {
    conditions.push('c.slug = ?');
    params.push(categorySlug);
  }

  if (isHealthyChoice !== null) {
    conditions.push('f.is_healthy_choice = ?');
    params.push(isHealthyChoice ? 1 : 0);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const [rows] = await pool.query(
    `SELECT f.id, f.category_id, c.name AS category_name, c.slug AS category_slug, c.role_in_body AS category_role_in_body,
            f.name, f.description, f.is_healthy_choice, f.serving_size, f.calories, f.protein_g, f.carbs_g, f.fiber_g, f.fat_g,
            f.key_vitamins, f.nutritional_info, f.image_url, f.created_at
     FROM food_items f
     INNER JOIN food_categories c ON c.id = f.category_id
     ${whereClause}
     ORDER BY f.is_healthy_choice DESC, f.category_id ASC, f.name ASC`,
    params,
  );

  return rows.map(formatFood);
}

async function getFoodById(id) {
  const [rows] = await pool.query(
    `SELECT f.id, f.category_id, c.name AS category_name, c.slug AS category_slug, c.role_in_body AS category_role_in_body,
            f.name, f.description, f.is_healthy_choice, f.serving_size, f.calories, f.protein_g, f.carbs_g, f.fiber_g, f.fat_g,
            f.key_vitamins, f.nutritional_info, f.image_url, f.created_at
     FROM food_items f
     INNER JOIN food_categories c ON c.id = f.category_id
     WHERE f.id = ?
     LIMIT 1`,
    [id],
  );
  return formatFood(rows[0]);
}

module.exports = {
  getAllCategories,
  getCategoryById,
  listFoods,
  getFoodById,
};
