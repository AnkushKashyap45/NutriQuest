const express = require('express');
const quizController = require('../controllers/quizController');
const authenticate = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', quizController.listQuizzes);
router.get('/history', authenticate, quizController.getQuizHistory);
router.get('/results/:attemptId', authenticate, quizController.getAttemptResult);
router.get('/:id', quizController.getQuizById);
router.get('/:id/questions', quizController.getQuizQuestions);
router.post('/:id/submit', authenticate, quizController.submitQuiz);

module.exports = router;
