const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../app');
const { pool } = require('../config/db');

let server;
let baseUrl;
const createdEmails = [];

async function registerTestChild(prefix) {
  const email = `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2, 8)}@test.local`;
  createdEmails.push(email);
  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Quiz Explorer', email, password: 'Password1' }),
  });
  const body = await res.json();
  return body.data;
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
  if (createdEmails.length > 0) {
    await pool.query('DELETE FROM users WHERE email IN (?)', [createdEmails]);
  }
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await pool.end();
});

test('GET /api/quizzes lists all quiz difficulty levels and validates filter', async () => {
  const res = await fetch(`${baseUrl}/api/quizzes`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.data.total, 3);
  assert.deepEqual(
    body.data.quizzes.map((q) => q.difficultyLevel),
    ['easy', 'medium', 'hard'],
  );

  const medRes = await fetch(`${baseUrl}/api/quizzes?difficulty=medium`);
  assert.equal(medRes.status, 200);
  const medBody = await medRes.json();
  assert.equal(medBody.data.total, 1);
  assert.equal(medBody.data.quizzes[0].title, 'Smart Plate Builder');

  const badRes = await fetch(`${baseUrl}/api/quizzes?difficulty=impossible`);
  assert.equal(badRes.status, 400);
});

test('GET /api/quizzes/:id/questions never exposes correct answers or explanations before submission', async () => {
  const res = await fetch(`${baseUrl}/api/quizzes/1/questions`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.data.total, 5);

  for (const question of body.data.questions) {
    assert.equal(question.correct_option, undefined);
    assert.equal(question.correctOption, undefined);
    assert.equal(question.answer, undefined);
    assert.equal(question.explanation, undefined);
    assert.equal(question.options.length, 4);
  }
});

test('Quiz submission validates input, ignores client scores, grades on server, and enforces ownership', async () => {
  const userA = await registerTestChild('quiz_a');
  const userB = await registerTestChild('quiz_b');

  // Unauthenticated submit blocked
  const unauthSubmit = await fetch(`${baseUrl}/api/quizzes/1/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ answers: [] }),
  });
  assert.equal(unauthSubmit.status, 401);

  const qRes = await fetch(`${baseUrl}/api/quizzes/1/questions`);
  const { questions } = (await qRes.json()).data;

  // Reject incomplete answers
  const incompleteRes = await fetch(`${baseUrl}/api/quizzes/1/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userA.token}` },
    body: JSON.stringify({
      answers: [{ questionId: questions[0].id, selectedOption: 'A' }],
    }),
  });
  assert.equal(incompleteRes.status, 400);

  // Reject duplicate questionId
  const dupRes = await fetch(`${baseUrl}/api/quizzes/1/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userA.token}` },
    body: JSON.stringify({
      answers: questions.map(() => ({ questionId: questions[0].id, selectedOption: 'A' })),
    }),
  });
  assert.equal(dupRes.status, 400);

  // Known Quiz 1 answers: 1=A, 2=B, 3=C, 4=D, 5=B
  // Submit 3 right (1,2,3) and 2 wrong (4,5), plus tampered score: 999
  const attempt1Res = await fetch(`${baseUrl}/api/quizzes/1/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userA.token}` },
    body: JSON.stringify({
      score: 999,
      answers: [
        { questionId: questions[0].id, selectedOption: 'A' },
        { questionId: questions[1].id, selectedOption: 'B' },
        { questionId: questions[2].id, selectedOption: 'C' },
        { questionId: questions[3].id, selectedOption: 'A' },
        { questionId: questions[4].id, selectedOption: 'A' },
      ],
    }),
  });
  assert.equal(attempt1Res.status, 201);
  const attempt1 = (await attempt1Res.json()).data;
  assert.equal(attempt1.attempt.score, 3);
  assert.equal(attempt1.attempt.totalQuestions, 5);
  assert.equal(attempt1.attempt.percentage, 60);
  assert.equal(attempt1.attempt.results.length, 5);
  assert.equal(attempt1.attempt.results[3].isCorrect, false);
  assert.equal(attempt1.attempt.results[3].correctOption, 'D');
  assert.ok(attempt1.attempt.results[3].explanation);
  assert.equal(attempt1.progress.completedQuizzes, 1);
  assert.equal(attempt1.progress.quizPerformance, 60);

  // Second attempt: 5/5 right
  const attempt2Res = await fetch(`${baseUrl}/api/quizzes/1/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userA.token}` },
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
  assert.equal(attempt2Res.status, 201);
  const attempt2 = (await attempt2Res.json()).data;
  assert.equal(attempt2.attempt.score, 5);
  assert.equal(attempt2.attempt.percentage, 100);
  assert.equal(attempt2.progress.quizPerformance, 80);
  assert.equal(attempt2.progress.bestQuizScore, 100);

  // History shows both attempts
  const histRes = await fetch(`${baseUrl}/api/quizzes/history`, {
    headers: { Authorization: `Bearer ${userA.token}` },
  });
  assert.equal(histRes.status, 200);
  const histBody = await histRes.json();
  assert.equal(histBody.data.total, 2);

  // Owner can inspect attempt result
  const detailRes = await fetch(`${baseUrl}/api/quizzes/results/${attempt1.attempt.attemptId}`, {
    headers: { Authorization: `Bearer ${userA.token}` },
  });
  assert.equal(detailRes.status, 200);
  const detailBody = await detailRes.json();
  assert.equal(detailBody.data.attempt.score, 3);
  assert.equal(detailBody.data.attempt.results.length, 5);

  // Another user cannot view User A's attempt
  const forbiddenRes = await fetch(`${baseUrl}/api/quizzes/results/${attempt1.attempt.attemptId}`, {
    headers: { Authorization: `Bearer ${userB.token}` },
  });
  assert.equal(forbiddenRes.status, 403);
});
