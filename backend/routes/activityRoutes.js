const express = require('express');
const activityController = require('../controllers/activityController');

const router = express.Router();

router.get('/', activityController.listActivities);
router.get('/:id', activityController.getActivityById);

module.exports = router;
