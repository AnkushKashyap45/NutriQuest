-- NutriQuest (Kids Nutrition Learning App) - Sample Educational Seed Data
-- Nutritional values are approximate educational references based on standard USDA serving sizes.

USE nutriquest_db;

-- 1. Food Categories
INSERT IGNORE INTO food_categories (id, slug, name, description, role_in_body, icon_key, color_theme, image_url) VALUES
(1, 'fruits', 'Fruits', 'Naturally sweet, colorful plant foods packed with vitamins, fiber, and water.', 'Give your body Vitamin C and fiber to keep your immune system strong and tummy happy.', 'apple', 'bg-[#ffe0d7] text-[#b94a31]', '/images/categories/fruits.png'),
(2, 'vegetables', 'Vegetables', 'Crunchy, leafy, and colorful veggies full of vitamins and minerals.', 'Protect your eyes, skin, and immune system with essential vitamins and antioxidants.', 'leaf', 'bg-[#e5f5d5] text-[#31743a]', '/images/categories/vegetables.png'),
(3, 'whole-grains', 'Whole Grains', 'Foods made from the entire grain kernel, like oats, brown rice, and whole wheat.', 'Provide steady, long-lasting energy so you can focus in class and play hard.', 'grain', 'bg-[#fff0c7] text-[#a25f11]', '/images/categories/grains.png'),
(4, 'proteins', 'Protein Power', 'Plant and animal foods like beans, eggs, fish, nuts, and lean meats.', 'Help build and repair muscles, skin, and cells as your body grows.', 'protein', 'bg-[#ffe0d7] text-[#b94a31]', '/images/categories/proteins.png'),
(5, 'dairy', 'Dairy & Calcium', 'Milk, yogurt, cheese, and calcium-fortified plant alternatives.', 'Strengthen bones and teeth with calcium, protein, and Vitamin D.', 'milk', 'bg-[#dff2f8] text-[#26728a]', '/images/categories/dairy.png'),
(6, 'healthy-fats', 'Healthy Fats', 'Nuts, seeds, avocados, and olive oil rich in unsaturated fats.', 'Support brain growth and help your body absorb fat-soluble vitamins (A, D, E, K).', 'spark', 'bg-[#e5f5d5] text-[#31743a]', '/images/categories/healthy-fats.png'),
(7, 'sometimes-foods', 'Sometimes Treats', 'Foods high in added sugar, salt, or saturated fat meant only as occasional treats.', 'Give quick sugar bursts without lasting nutrients; enjoy small amounts only once in a while.', 'spark', 'bg-[#fff0c7] text-[#a25f11]', '/images/categories/treats.png');

-- 2. Food Items (accurate approximate USDA-style educational references per serving)
INSERT IGNORE INTO food_items (id, category_id, name, description, is_healthy_choice, serving_size, calories, protein_g, carbs_g, fiber_g, fat_g, key_vitamins, nutritional_info, image_url) VALUES
(1, 1, 'Apple', 'Crisp orchard fruit that makes an easy, crunchy snack with the peel left on.', 1, '1 medium apple (182g)', 95.0, 0.5, 25.0, 4.4, 0.3, 'Vitamin C, Potassium', 'Approximate educational reference per 1 medium apple (182g): 95 kcal, 4.4g dietary fiber, low fat, naturally cholesterol-free.', '/images/foods/apple.jpg'),
(2, 1, 'Banana', 'Soft, naturally sweet yellow fruit great before sports or in oatmeal.', 1, '1 medium banana (118g)', 105.0, 1.3, 27.0, 3.1, 0.4, 'Potassium, Vitamin B6, Vitamin C', 'Approximate educational reference per 1 medium banana (118g): 105 kcal, ~422mg potassium for healthy muscle function.', '/images/foods/banana.jpg'),
(3, 1, 'Strawberries', 'Juicy red berries bursting with vitamin C and natural sweetness.', 1, '1 cup sliced (150g)', 49.0, 1.0, 11.7, 3.0, 0.5, 'Vitamin C, Folate, Manganese', 'Approximate educational reference per 1 cup sliced (150g): 49 kcal, rich source of Vitamin C and antioxidants.', '/images/foods/strawberries.jpg'),
(4, 2, 'Broccoli', 'Tiny green tree-shaped florets packed with vitamins and plant fiber.', 1, '1 cup chopped raw (91g)', 31.0, 2.6, 6.0, 2.4, 0.3, 'Vitamin C, Vitamin K, Folate', 'Approximate educational reference per 1 cup raw (91g): 31 kcal, high in Vitamins C and K.', '/images/foods/broccoli.jpg'),
(5, 2, 'Carrots', 'Bright orange crunchy roots rich in beta-carotene for healthy eyesight.', 1, '1 medium carrot (61g)', 25.0, 0.6, 5.8, 1.7, 0.1, 'Vitamin A (beta-carotene), Vitamin K', 'Approximate educational reference per 1 medium carrot (61g): 25 kcal, provides over 100% of a child''s daily Vitamin A target.', '/images/foods/carrots.jpg'),
(6, 2, 'Spinach', 'Tender dark-green leaves that blend easily into meals and salads.', 1, '1 cup raw (30g)', 7.0, 0.9, 1.1, 0.7, 0.1, 'Vitamin A, Vitamin K, Folate, Iron', 'Approximate educational reference per 1 cup raw (30g): 7 kcal, dense in leafy-green micronutrients.', '/images/foods/spinach.jpg'),
(7, 3, 'Oatmeal', 'Warm whole-grain breakfast made from rolled or steel-cut oats.', 1, '1 cup cooked in water (234g)', 158.0, 5.5, 27.4, 4.0, 3.2, 'Iron, Magnesium, Thiamin (B1)', 'Approximate educational reference per 1 cup cooked (234g): 158 kcal, contains soluble beta-glucan fiber for steady energy.', '/images/foods/oatmeal.jpg'),
(8, 3, 'Whole Wheat Bread', 'Hearty bread baked with whole-grain flour rather than refined white flour.', 1, '1 slice (28g)', 69.0, 3.6, 11.6, 1.9, 0.9, 'Niacin (B3), Manganese, Selenium', 'Approximate educational reference per 1 slice (28g): 69 kcal, retains whole-grain bran and germ fiber.', '/images/foods/whole-wheat-bread.jpg'),
(9, 3, 'Brown Rice', 'Nutty whole-grain rice with its nutritious outer bran layer intact.', 1, '1 cup cooked (195g)', 216.0, 5.0, 44.8, 3.5, 1.8, 'Manganese, Magnesium, Vitamin B6', 'Approximate educational reference per 1 cup cooked (195g): 216 kcal, source of complex carbohydrates.', '/images/foods/brown-rice.jpg'),
(10, 4, 'Boiled Egg', 'Complete protein food that is quick to pack for lunches or breakfast.', 1, '1 large egg (50g)', 78.0, 6.3, 0.6, 0.0, 5.3, 'Vitamin B12, Choline, Vitamin D', 'Approximate educational reference per 1 large boiled egg (50g): 78 kcal, 6.3g high-quality protein.', '/images/foods/boiled-egg.jpg'),
(11, 4, 'Black Beans', 'Plant-based protein powerhouse also loaded with digestive fiber.', 1, '1/2 cup cooked (86g)', 114.0, 7.6, 20.4, 7.5, 0.5, 'Folate, Iron, Potassium', 'Approximate educational reference per 1/2 cup cooked (86g): 114 kcal, 7.6g protein and 7.5g fiber.', '/images/foods/black-beans.jpg'),
(12, 4, 'Grilled Chicken Breast', 'Lean poultry cut that supplies muscle-building protein without excess fat.', 1, '3 oz / 85g cooked', 140.0, 26.0, 0.0, 0.0, 3.0, 'Niacin (B3), Vitamin B6, Phosphorus', 'Approximate educational reference per 85g cooked skinless breast: 140 kcal, 26g lean protein.', '/images/foods/grilled-chicken-breast.jpg'),
(13, 5, 'Low-Fat Milk', 'Classic calcium-rich drink that supports growing bones and teeth.', 1, '1 cup / 244g (1% milk)', 102.0, 8.2, 12.2, 0.0, 2.4, 'Calcium, Vitamin D, Vitamin B12', 'Approximate educational reference per 1 cup (244g): 102 kcal, ~305mg calcium and 8.2g protein.', '/images/foods/low-fat-milk.jpg'),
(14, 5, 'Plain Greek Yogurt', 'Creamy strained yogurt rich in protein and gut-friendly probiotics.', 1, '170g (6 oz) nonfat plain', 100.0, 17.0, 6.1, 0.0, 0.7, 'Calcium, Vitamin B12, Riboflavin', 'Approximate educational reference per 170g serving: 100 kcal, 17g protein, no added sugar when plain.', '/images/foods/plain-greek-yogurt.jpg'),
(15, 6, 'Avocado', 'Creamy green fruit rich in heart-healthy monounsaturated fats and fiber.', 1, '1/2 medium avocado (75g)', 120.0, 1.5, 6.4, 5.0, 11.0, 'Folate, Potassium, Vitamin E', 'Approximate educational reference per 1/2 medium avocado (75g): 120 kcal, mostly unsaturated fats and 5g fiber.', '/images/foods/avocado.jpg'),
(16, 6, 'Almonds', 'Crunchy tree nuts offering healthy fats, Vitamin E, and plant protein.', 1, '1 oz / ~23 almonds (28g)', 164.0, 6.0, 6.1, 3.5, 14.2, 'Vitamin E, Magnesium, Manganese', 'Approximate educational reference per 28g serving: 164 kcal, nutrient-dense snack (mind age-appropriate choking safety for very young kids).', '/images/foods/almonds.jpg'),
(17, 7, 'Sugary Soda', 'Sweetened carbonated beverage high in added sugars with almost no vitamins or fiber.', 0, '1 can (355ml / 12 fl oz)', 140.0, 0.0, 39.0, 0.0, 0.0, 'None (high added sugar)', 'Approximate educational reference per 355ml can: ~140 kcal and ~39g added sugar (~9-10 teaspoons). Better swapped for water or milk!', '/images/foods/sugary-soda.jpg'),
(18, 7, 'Deep-Fried Potato Chips', 'Salty, crunchy fried snack high in sodium and added cooking fats.', 0, '1 oz bag (28g)', 152.0, 2.0, 15.0, 1.4, 9.8, 'Minimal (high sodium & fat)', 'Approximate educational reference per 28g serving: 152 kcal, ~10g fat. Save for rare treats and choose baked veggies or nuts daily.', '/images/foods/potato-chips.jpg');

UPDATE food_items
SET image_url = CASE id
  WHEN 1 THEN '/images/foods/apple.jpg'
  WHEN 2 THEN '/images/foods/banana.jpg'
  WHEN 3 THEN '/images/foods/strawberries.jpg'
  WHEN 4 THEN '/images/foods/broccoli.jpg'
  WHEN 5 THEN '/images/foods/carrots.jpg'
  WHEN 6 THEN '/images/foods/spinach.jpg'
  WHEN 7 THEN '/images/foods/oatmeal.jpg'
  WHEN 8 THEN '/images/foods/whole-wheat-bread.jpg'
  WHEN 9 THEN '/images/foods/brown-rice.jpg'
  WHEN 10 THEN '/images/foods/boiled-egg.jpg'
  WHEN 11 THEN '/images/foods/black-beans.jpg'
  WHEN 12 THEN '/images/foods/grilled-chicken-breast.jpg'
  WHEN 13 THEN '/images/foods/low-fat-milk.jpg'
  WHEN 14 THEN '/images/foods/plain-greek-yogurt.jpg'
  WHEN 15 THEN '/images/foods/avocado.jpg'
  WHEN 16 THEN '/images/foods/almonds.jpg'
  WHEN 17 THEN '/images/foods/sugary-soda.jpg'
  WHEN 18 THEN '/images/foods/potato-chips.jpg'
  ELSE image_url
END
WHERE id BETWEEN 1 AND 18 AND (image_url IS NULL OR image_url = '');

-- 3. Quizzes (3 progressive difficulty levels)
INSERT IGNORE INTO quizzes (id, title, description, difficulty_level, category_id) VALUES
(1, 'Food Group Explorer', 'Learn the basics of the food groups and how they help your body every day.', 'easy', NULL),
(2, 'Smart Plate Builder', 'Practice building balanced meals and choosing healthy snacks and drinks.', 'medium', NULL),
(3, 'Nutrition Champion Challenge', 'Test your knowledge of vitamins, minerals, fiber, and smart food labels.', 'hard', NULL);

-- 4. Quiz Questions (5 questions per quiz level = 15 questions total)
INSERT IGNORE INTO quiz_questions (id, quiz_id, category_id, food_category, difficulty_level, question_text, option_a, option_b, option_c, option_d, correct_option, explanation) VALUES
-- Quiz 1: Easy
(1, 1, 1, 'Fruits & Vegetables', 'easy', 'Which food group gives you lots of vitamins to help keep your body strong?', 'Fruits and vegetables', 'Candy and sweets', 'Cooking oils only', 'Fizzy sodas', 'A', 'Fruits and vegetables are rich in essential vitamins like Vitamin A and Vitamin C that protect your body.'),
(2, 1, 4, 'Proteins', 'easy', 'Which food choice helps build strong muscles as you grow?', 'Sugary soda', 'Beans and eggs', 'Gummy candy', 'Potato chips', 'B', 'Beans and eggs provide protein, which helps build and repair muscles and tissues.'),
(3, 1, NULL, 'Balanced Plate', 'easy', 'What makes a healthy, balanced plate at mealtime?', 'Eating only one food every day', 'Mostly sugary desserts', 'A colorful mix from different food groups', 'Skipping vegetables completely', 'C', 'Eating foods from different groups (fruits, veggies, grains, protein, and dairy) gives your body every nutrient it needs.'),
(4, 1, 5, 'Dairy & Calcium', 'easy', 'Which mineral in milk and yogurt helps build strong bones and teeth?', 'Sodium', 'Sugar', 'Food coloring', 'Calcium', 'D', 'Calcium works together with Vitamin D to keep growing bones and teeth strong.'),
(5, 1, 3, 'Whole Grains', 'easy', 'Which grain food gives you steady energy to learn and play?', 'Cotton candy', 'Oatmeal', 'Fruit punch', 'Butter', 'B', 'Whole grains like oatmeal release energy slowly so you stay energized longer.'),

-- Quiz 2: Medium
(6, 2, 1, 'Fruits', 'medium', 'Which snack gives you natural sweetness plus helpful dietary fiber?', 'A bottle of lemon soda', 'A lollipop', 'A fresh apple with its peel', 'Salted potato chips', 'C', 'Whole fruits like apples have natural sugar paired with dietary fiber, which slows digestion and supports tummy health.'),
(7, 2, 2, 'Vegetables', 'medium', 'Why are bright orange carrots especially good for your eyes?', 'They are full of caffeine', 'They are made of pure fat', 'They replace drinking water completely', 'They contain Vitamin A (beta-carotene)', 'D', 'Carrots contain beta-carotene, which your body converts into Vitamin A to support healthy vision.'),
(8, 2, 7, 'Sometimes Treats', 'medium', 'What is the healthiest everyday drink choice when you feel thirsty?', 'Plain water or low-fat milk', 'Energy drinks', 'Sweetened soda', 'Syrup-flavored punch', 'A', 'Plain water hydrates your body with zero added sugar, and milk adds protein and calcium.'),
(9, 2, 4, 'Proteins', 'medium', 'Which pair gives you a great mix of plant protein and fiber?', 'White sugar and syrup', 'Black beans and brown rice', 'Soda and candy', 'Butter and oil', 'B', 'Black beans and brown rice combine plant protein with complex carbs and dietary fiber.'),
(10, 2, 3, 'Whole Grains', 'medium', 'Why is whole wheat bread usually a smarter choice than white bread?', 'It has twice as much added sugar', 'It contains zero carbohydrates', 'It keeps the grain''s fiber and natural B vitamins', 'It never spoils', 'C', 'Whole wheat flour keeps the nutritious bran and germ of the grain, providing more fiber and vitamins.'),

-- Quiz 3: Hard
(11, 3, 6, 'Healthy Fats', 'hard', 'Why does your body need small amounts of healthy fats from foods like avocados and almonds?', 'They turn directly into muscle without protein', 'They help your brain grow and absorb vitamins A, D, E, and K', 'They replace all fruits and vegetables', 'They contain only Vitamin C', 'B', 'Unsaturated fats support brain development and help your body absorb fat-soluble vitamins.'),
(12, 3, 1, 'Fruits & Vegetables', 'hard', 'What does "eat the rainbow" mean in nutrition?', 'Eating rainbow-colored candy every morning', 'Drinking brightly dyed sodas', 'Eating only yellow foods all week', 'Choosing different colored fruits and vegetables for varied vitamins', 'D', 'Different natural plant colors come from different phytonutrients and vitamins, so variety gives wider health benefits.'),
(13, 3, 5, 'Dairy & Calcium', 'hard', 'Which yogurt choice usually gives more protein with less added sugar?', 'Plain Greek yogurt topped with fresh berries', 'Chocolate pudding cup', 'Candy-topped ice cream', 'Fruit-flavored soda float', 'A', 'Plain Greek yogurt is naturally high in protein and calcium, and fresh berries add flavor without excess refined sugar.'),
(14, 3, 7, 'Sometimes Treats', 'hard', 'A standard 355ml can of sugary soda contains roughly how many calories from added sugar?', '0 calories and 0g sugar', 'Only 5 calories', 'About 140 calories (~39g sugar)', 'About 500g of protein', 'C', 'A typical 12 oz (355ml) can of sugary soda packs around 140 calories and roughly 39g of added sugar without helpful nutrients.'),
(15, 3, 2, 'Vegetables', 'hard', 'Which leafy green vegetable provides Vitamin A, Vitamin K, folate, and iron with very few calories?', 'Candy canes', 'Spinach', 'Potato chips', 'Gummy bears', 'B', 'Spinach is a nutrient-dense leafy green packed with multiple vitamins and minerals.');

-- 5. Educational Activities (Fun + Food Camps)
INSERT IGNORE INTO educational_activities (id, title, description, instructions, category_id, category, duration_minutes, age_group, image_url) VALUES
(1, 'Rainbow Plate Workshop', 'Choose five colorful whole foods and learn what each color does to keep your body healthy.', '1. Draw a plate divided into four sections.\n2. Pick a red or orange fruit/veggie, a leafy green veggie, a whole grain, and a protein food.\n3. Name one vitamin or benefit for each color you chose!', 2, 'Balanced Diets', 30, 'Ages 7-12', NULL),
(2, 'Smart Snack Swap Game', 'Practice turning everyday sugary or salty snacks into tasty, nutrient-rich choices.', '1. List three common snacks like soda, chips, or candy.\n2. Match each one with a healthier swap such as water with fruit slices, roasted nuts/seeds, or apple wedges with yogurt.\n3. Taste or sketch your favorite new snack combo!', 7, 'Healthy Choices', 20, 'Ages 6-12', NULL),
(3, 'Veggie & Fruit Detective', 'Explore how different fruits and vegetables help eyes, skin, digestion, and energy.', '1. Pick 3 fruits or vegetables from the Food Explorer section.\n2. Check their key vitamins and fiber content.\n3. Share one fun fact about how each food helps your body!', 1, 'Fruits & Vegetables', 25, 'Ages 7-12', NULL),
(4, 'Build a Power Breakfast', 'Design a morning meal with whole grains, protein, and fruit for steady school-day energy.', '1. Start with a whole-grain base like oatmeal or whole wheat toast.\n2. Add a protein such as boiled egg, milk, or Greek yogurt.\n3. Top with sliced bananas or strawberries for vitamins and natural flavor!', 3, 'Whole Grains & Protein', 20, 'Ages 7-12', NULL);
