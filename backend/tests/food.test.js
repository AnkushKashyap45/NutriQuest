const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../app');
const { pool } = require('../config/db');

let server;
let baseUrl;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await pool.end();
});

test('GET /api/categories returns seeded food categories with food counts', async () => {
  const res = await fetch(`${baseUrl}/api/categories`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.data.total, 7);
  assert.equal(body.data.categories[0].name, 'Fruits');
  assert.ok(body.data.categories[0].roleInBody);
  assert.ok(body.data.categories[0].foodCount >= 1);
});

test('GET /api/categories/:id and /foods return category details and items, with 400/404 validation', async () => {
  const catRes = await fetch(`${baseUrl}/api/categories/1`);
  assert.equal(catRes.status, 200);
  const catBody = await catRes.json();
  assert.equal(catBody.data.category.slug, 'fruits');

  const foodsRes = await fetch(`${baseUrl}/api/categories/1/foods`);
  assert.equal(foodsRes.status, 200);
  const foodsBody = await foodsRes.json();
  assert.equal(foodsBody.data.category.id, 1);
  assert.ok(foodsBody.data.foods.length >= 3);
  assert.ok(foodsBody.data.foods.every((food) => food.categoryId === 1));

  const badIdRes = await fetch(`${baseUrl}/api/categories/not-a-number`);
  assert.equal(badIdRes.status, 400);

  const missingRes = await fetch(`${baseUrl}/api/categories/99999`);
  assert.equal(missingRes.status, 404);
});

test('GET /api/foods supports search, healthy filter, and category slug filter', async () => {
  const allRes = await fetch(`${baseUrl}/api/foods`);
  assert.equal(allRes.status, 200);
  const allBody = await allRes.json();
  assert.equal(allBody.data.total, 18);

  const searchRes = await fetch(`${baseUrl}/api/foods?q=carrot`);
  assert.equal(searchRes.status, 200);
  const searchBody = await searchRes.json();
  assert.equal(searchBody.data.total, 1);
  assert.equal(searchBody.data.foods[0].name, 'Carrots');
  assert.equal(searchBody.data.foods[0].isHealthyChoice, true);
  assert.ok(searchBody.data.foods[0].nutrition.servingSize);

  const treatsRes = await fetch(`${baseUrl}/api/foods?healthy=false`);
  assert.equal(treatsRes.status, 200);
  const treatsBody = await treatsRes.json();
  assert.equal(treatsBody.data.total, 2);
  assert.ok(treatsBody.data.foods.every((food) => food.isHealthyChoice === false));

  const slugRes = await fetch(`${baseUrl}/api/foods?category=dairy`);
  assert.equal(slugRes.status, 200);
  const slugBody = await slugRes.json();
  assert.ok(slugBody.data.foods.length >= 2);
  assert.ok(slugBody.data.foods.every((food) => food.categorySlug === 'dairy'));

  const badFilterRes = await fetch(`${baseUrl}/api/foods?healthy=maybe`);
  assert.equal(badFilterRes.status, 400);
});

test('GET /api/foods/:id returns detailed nutritional info and validates ID', async () => {
  const res = await fetch(`${baseUrl}/api/foods/1`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.data.food.name, 'Apple');
  assert.equal(body.data.food.nutrition.calories, 95);
  assert.match(body.data.food.nutrition.summary, /Approximate educational reference/);

  const badRes = await fetch(`${baseUrl}/api/foods/abc`);
  assert.equal(badRes.status, 400);

  const missingRes = await fetch(`${baseUrl}/api/foods/99999`);
  assert.equal(missingRes.status, 404);
});

test('GET /api/activities and /api/activities/:id return educational camp activities', async () => {
  const listRes = await fetch(`${baseUrl}/api/activities`);
  assert.equal(listRes.status, 200);
  const listBody = await listRes.json();
  assert.equal(listBody.data.total, 4);
  assert.equal(listBody.data.activities[0].title, 'Rainbow Plate Workshop');

  const itemRes = await fetch(`${baseUrl}/api/activities/1`);
  assert.equal(itemRes.status, 200);
  const itemBody = await itemRes.json();
  assert.ok(itemBody.data.activity.instructions.length > 0);
});
