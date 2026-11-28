const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../app');
const { pool } = require('../config/db');

let server;
let baseUrl;
const createdEmails = [];

async function registerChild(prefix) {
  const email = `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2, 8)}@test.local`;
  createdEmails.push(email);
  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Progress Kid', email, password: 'Password1' }),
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
  if (createdEmails.length > 0) {
    await pool.query('DELETE FROM users WHERE email IN (?)', [createdEmails]);
  }
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await pool.end();
});

test('Learning progress tracks activity completions without double-counting, quiz scores, milestones, and history', async () => {
  const userA = await registerChild('prog_a');
  const userB = await registerChild('prog_b');

  // Initial summary
  const initRes = await fetch(`${baseUrl}/api/progress/summary`, {
    headers: { Authorization: `Bearer ${userA.token}` },
  });
  assert.equal(initRes.status, 200);
  const initSummary = (await initRes.json()).data.summary;
  assert.equal(initSummary.completedActivities, 0);
  assert.equal(initSummary.completedQuizzes, 0);
  assert.equal(initSummary.totalActivities, 4);
  assert.equal(initSummary.totalQuizzes, 3);
  assert.equal(initSummary.learningProgress, 0);

  // Invalid / missing activity checks
  const badAct = await fetch(`${baseUrl}/api/progress/activities/abc/complete`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${userA.token}` },
  });
  assert.equal(badAct.status, 400);

  const missingAct = await fetch(`${baseUrl}/api/progress/activities/99999/complete`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${userA.token}` },
  });
  assert.equal(missingAct.status, 404);

  // First activity completion (1/7 = 14.29%)
  const act1Res = await fetch(`${baseUrl}/api/progress/activities/1/complete`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${userA.token}` },
  });
  assert.equal(act1Res.status, 201);
  const act1Body = (await act1Res.json()).data;
  assert.equal(act1Body.alreadyCompleted, false);
  assert.equal(act1Body.summary.completedActivities, 1);
  assert.equal(act1Body.summary.learningProgress, 14.29);

  // Duplicate activity completion returns 200 and does not double-count
  const act1DupRes = await fetch(`${baseUrl}/api/progress/activities/1/complete`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${userA.token}` },
  });
  assert.equal(act1DupRes.status, 200);
  const act1DupBody = (await act1DupRes.json()).data;
  assert.equal(act1DupBody.alreadyCompleted, true);
  assert.equal(act1DupBody.summary.completedActivities, 1);

  // Complete Quiz 1 (5/5 = 100%)
  const qRes = await fetch(`${baseUrl}/api/quizzes/1/questions`);
  const { questions } = (await qRes.json()).data;
  const submitRes = await fetch(`${baseUrl}/api/quizzes/1/submit`, {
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
  assert.equal(submitRes.status, 201);

  // Full progress endpoint (2/7 = 28.57%)
  const progRes = await fetch(`${baseUrl}/api/progress`, {
    headers: { Authorization: `Bearer ${userA.token}` },
  });
  assert.equal(progRes.status, 200);
  const progBody = (await progRes.json()).data;
  assert.equal(progBody.summary.completedActivities, 1);
  assert.equal(progBody.summary.completedQuizzes, 1);
  assert.equal(progBody.summary.quizPerformance, 100);
  assert.equal(progBody.summary.bestQuizScore, 100);
  assert.equal(progBody.summary.learningProgress, 28.57);
  assert.deepEqual(progBody.completedActivityIds, [1]);
  assert.equal(progBody.quizBreakdown.length, 3);
  assert.equal(progBody.quizBreakdown[0].completed, true);
  assert.equal(progBody.quizBreakdown[1].completed, false);

  const earnedIds = progBody.milestones.filter((m) => m.earned).map((m) => m.id);
  assert.deepEqual(earnedIds, ['first-quiz', 'nutrition-star', 'camp-explorer']);

  // Combined history timeline
  const histRes = await fetch(`${baseUrl}/api/progress/history`, {
    headers: { Authorization: `Bearer ${userA.token}` },
  });
  assert.equal(histRes.status, 200);
  const histBody = (await histRes.json()).data;
  assert.equal(histBody.quizAttempts.length, 1);
  assert.equal(histBody.completedActivities.length, 1);
  assert.equal(histBody.timeline.length, 2);

  // User isolation: User B has 0 progress
  const userBRes = await fetch(`${baseUrl}/api/progress/summary`, {
    headers: { Authorization: `Bearer ${userB.token}` },
  });
  assert.equal(userBRes.status, 200);
  const userBSummary = (await userBRes.json()).data.summary;
  assert.equal(userBSummary.completedActivities, 0);
  assert.equal(userBSummary.completedQuizzes, 0);
  assert.equal(userBSummary.learningProgress, 0);
});
