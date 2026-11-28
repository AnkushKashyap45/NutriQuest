const express = require('express');
const progressController = require('../controllers/progressController');
const authenticate = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticate);
router.get('/', progressController.getProgress);
router.get('/summary', progressController.getProgressSummary);
router.get('/history', progressController.getProgressHistory);
router.post('/activities/:activityId/complete', progressController.completeActivity);

module.exports = router;
