const express = require('express');
const foodController = require('../controllers/foodController');

const router = express.Router();

router.get('/categories', foodController.listCategories);
router.get('/categories/:id', foodController.getCategoryById);
router.get('/categories/:id/foods', foodController.getFoodsByCategory);

router.get('/foods', foodController.listFoods);
router.get('/foods/:id', foodController.getFoodById);

module.exports = router;
