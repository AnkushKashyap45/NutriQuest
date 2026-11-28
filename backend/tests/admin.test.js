const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const app = require('../app');
const { pool } = require('../config/db');

let server;
let baseUrl;
const createdEmails = [];
const cleanupCategoryIds = [];
const cleanupFoodIds = [];
const cleanupQuestionIds = [];
const cleanupActivityIds = [];

async function createAdminAndLogin() {
  const email = `admin_${Date.now()}_${Math.random().toString(16).slice(2, 8)}@test.local`;
  createdEmails.push(email);
  const hash = await bcrypt.hash('AdminPass1', 10);
  await pool.query(
    "INSERT INTO users (name, email, password_hash, role) VALUES ('Admin Tester', ?, ?, 'admin')",
    [email, hash],
  );
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'AdminPass1' }),
  });
  return (await res.json()).data;
}

async function registerChild() {
  const email = `student_${Date.now()}_${Math.random().toString(16).slice(2, 8)}@test.local`;
  createdEmails.push(email);
  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Student Tester', email, password: 'Password1' }),
  });
  return (await res.json()).data;
}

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
  if (cleanupActivityIds.length > 0) {
    await pool.query('DELETE FROM educational_activities WHERE id IN (?)', [cleanupActivityIds]);
  }
  if (cleanupQuestionIds.length > 0) {
    await pool.query('DELETE FROM quiz_questions WHERE id IN (?)', [cleanupQuestionIds]);
  }
  if (cleanupFoodIds.length > 0) {
    await pool.query('DELETE FROM food_items WHERE id IN (?)', [cleanupFoodIds]);
  }
  if (cleanupCategoryIds.length > 0) {
    await pool.query('DELETE FROM food_categories WHERE id IN (?)', [cleanupCategoryIds]);
  }
  if (createdEmails.length > 0) {
    await pool.query('DELETE FROM users WHERE email IN (?)', [createdEmails]);
  }
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await pool.end();
});

test('Admin endpoints enforce role-based authorization and manage categories, foods, questions, activities, and performance', async () => {
  const admin = await createAdminAndLogin();
  const student = await registerChild();

  // Child blocked from admin routes
  const childBlocked = await fetch(`${baseUrl}/api/admin/users`, {
    headers: { Authorization: `Bearer ${student.token}` },
  });
  assert.equal(childBlocked.status, 403);

  // Overview & Users
  const overviewRes = await fetch(`${baseUrl}/api/admin/overview`, {
    headers: { Authorization: `Bearer ${admin.token}` },
  });
  assert.equal(overviewRes.status, 200);
  const overview = (await overviewRes.json()).data.overview;
  assert.ok(overview.totalCategories >= 7);
  assert.ok(overview.totalFoods >= 18);
  assert.ok(overview.totalQuestions >= 15);

  const usersRes = await fetch(`${baseUrl}/api/admin/users`, {
    headers: { Authorization: `Bearer ${admin.token}` },
  });
  assert.equal(usersRes.status, 200);
  const users = (await usersRes.json()).data.users;
  assert.ok(users.length >= 2);
  assert.ok(users.every((u) => u.password_hash === undefined && u.passwordHash === undefined));

  // Category CRUD (cannot delete category with existing foods)
  const delOccupiedCat = await fetch(`${baseUrl}/api/admin/categories/1`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${admin.token}` },
  });
  assert.equal(delOccupiedCat.status, 409);

  const createCatRes = await fetch(`${baseUrl}/api/admin/categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${admin.token}` },
    body: JSON.stringify({
      name: `Hydration Test ${Date.now()}`,
      description: 'Refreshing drinks that hydrate without added sugar.',
      roleInBody: 'Helps regulate temperature and keep cells hydrated.',
      iconKey: 'milk',
    }),
  });
  assert.equal(createCatRes.status, 201);
  const createdCat = (await createCatRes.json()).data.category;
  cleanupCategoryIds.push(createdCat.id);

  const updateCatRes = await fetch(`${baseUrl}/api/admin/categories/${createdCat.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${admin.token}` },
    body: JSON.stringify({ description: 'Updated hydration description.' }),
  });
  assert.equal(updateCatRes.status, 200);
  assert.equal((await updateCatRes.json()).data.category.description, 'Updated hydration description.');

  // Food CRUD
  const createFoodRes = await fetch(`${baseUrl}/api/admin/foods`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${admin.token}` },
    body: JSON.stringify({
      categoryId: createdCat.id,
      name: 'Coconut Water Test',
      description: 'Naturally refreshing drink.',
      isHealthyChoice: true,
      servingSize: '1 cup (240ml)',
      calories: 46,
      proteinG: 1.7,
      carbsG: 8.9,
      fiberG: 2.6,
      fatG: 0.5,
      keyVitamins: 'Potassium, Magnesium',
    }),
  });
  assert.equal(createFoodRes.status, 201);
  const createdFood = (await createFoodRes.json()).data.food;
  cleanupFoodIds.push(createdFood.id);

  const updateFoodRes = await fetch(`${baseUrl}/api/admin/foods/${createdFood.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${admin.token}` },
    body: JSON.stringify({ calories: 45, isHealthyChoice: true }),
  });
  assert.equal(updateFoodRes.status, 200);
  assert.equal((await updateFoodRes.json()).data.food.nutrition.calories, 45);

  const delFoodRes = await fetch(`${baseUrl}/api/admin/foods/${createdFood.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${admin.token}` },
  });
  assert.equal(delFoodRes.status, 200);

  const delCatRes = await fetch(`${baseUrl}/api/admin/categories/${createdCat.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${admin.token}` },
  });
  assert.equal(delCatRes.status, 200);

  // Quiz Questions CRUD + validation
  const listQRes = await fetch(`${baseUrl}/api/admin/questions?quizId=1`, {
    headers: { Authorization: `Bearer ${admin.token}` },
  });
  assert.equal(listQRes.status, 200);
  const adminQuestions = (await listQRes.json()).data.questions;
  assert.ok(adminQuestions.length >= 5);
  assert.ok(adminQuestions[0].correctOption);
  assert.ok(adminQuestions[0].explanation);

  const invalidQRes = await fetch(`${baseUrl}/api/admin/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${admin.token}` },
    body: JSON.stringify({
      quizId: 1,
      questionText: 'Invalid D without optionD?',
      optionA: 'Yes',
      optionB: 'No',
      optionC: 'Maybe',
      optionD: '',
      correctOption: 'D',
      explanation: 'Should fail validation.',
    }),
  });
  assert.equal(invalidQRes.status, 400);

  const createQRes = await fetch(`${baseUrl}/api/admin/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${admin.token}` },
    body: JSON.stringify({
      quizId: 1,
      categoryId: 1,
      foodCategory: 'Fruits',
      difficultyLevel: 'easy',
      questionText: 'Which fruit is rich in Vitamin C?',
      optionA: 'Orange',
      optionB: 'Potato chip',
      optionC: 'Soda',
      optionD: 'Candy bar',
      correctOption: 'A',
      explanation: 'Oranges are packed with Vitamin C.',
    }),
  });
  assert.equal(createQRes.status, 201);
  const createdQ = (await createQRes.json()).data.question;
  cleanupQuestionIds.push(createdQ.id);

  const updateQRes = await fetch(`${baseUrl}/api/admin/questions/${createdQ.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${admin.token}` },
    body: JSON.stringify({ explanation: 'Oranges and citrus fruits provide Vitamin C.' }),
  });
  assert.equal(updateQRes.status, 200);

  const delQRes = await fetch(`${baseUrl}/api/admin/questions/${createdQ.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${admin.token}` },
  });
  assert.equal(delQRes.status, 200);

  // Activities CRUD + student performance monitoring
  const createActRes = await fetch(`${baseUrl}/api/admin/activities`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${admin.token}` },
    body: JSON.stringify({
      title: `Hydration Challenge ${Date.now()}`,
      description: 'Track glasses of water each day.',
      instructions: '1. Drink water after play.\n2. Record each cup.',
      categoryId: 1,
      category: 'Hydration',
      durationMinutes: 15,
      ageGroup: 'Ages 7-12',
    }),
  });
  assert.equal(createActRes.status, 201);
  const createdAct = (await createActRes.json()).data.activity;
  cleanupActivityIds.push(createdAct.id);

  const updateActRes = await fetch(`${baseUrl}/api/admin/activities/${createdAct.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${admin.token}` },
    body: JSON.stringify({ durationMinutes: 20 }),
  });
  assert.equal(updateActRes.status, 200);
  assert.equal((await updateActRes.json()).data.activity.durationMinutes, 20);

  // Student completes the activity and submits Quiz 1
  await fetch(`${baseUrl}/api/progress/activities/${createdAct.id}/complete`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${student.token}` },
  });

  const qRes = await fetch(`${baseUrl}/api/quizzes/1/questions`);
  const { questions } = (await qRes.json()).data;
  await fetch(`${baseUrl}/api/quizzes/1/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${student.token}` },
    body: JSON.stringify({
      answers: [
        { questionId: questions[0].id, selectedOption: 'A' },
        { questionId: questions[1].id, selectedOption: 'B' },
        { questionId: questions[2].id, selectedOption: 'C' },
        { questionId: questions[3].id, selectedOption: 'D' },
        { questionId: questions[4].id, selectedOption: 'B' },
      ],
    }),
  });

  const attemptsRes = await fetch(`${baseUrl}/api/admin/attempts?userId=${student.user.id}`, {
    headers: { Authorization: `Bearer ${admin.token}` },
  });
  assert.equal(attemptsRes.status, 200);
  const attempts = (await attemptsRes.json()).data.attempts;
  assert.equal(attempts.length, 1);
  assert.equal(attempts[0].percentage, 100);

  const perfRes = await fetch(`${baseUrl}/api/admin/performance`, {
    headers: { Authorization: `Bearer ${admin.token}` },
  });
  assert.equal(perfRes.status, 200);
  const studentPerf = (await perfRes.json()).data.students.find((s) => s.userId === student.user.id);
  assert.ok(studentPerf);
  assert.equal(studentPerf.completedActivities, 1);
  assert.equal(studentPerf.averageScore, 100);

  const adminActListRes = await fetch(`${baseUrl}/api/admin/activities`, {
    headers: { Authorization: `Bearer ${admin.token}` },
  });
  assert.equal(adminActListRes.status, 200);
  const matchedAct = (await adminActListRes.json()).data.activities.find((a) => a.id === createdAct.id);
  assert.equal(matchedAct.completionCount, 1);

  const delActRes = await fetch(`${baseUrl}/api/admin/activities/${createdAct.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${admin.token}` },
  });
  assert.equal(delActRes.status, 200);
});
