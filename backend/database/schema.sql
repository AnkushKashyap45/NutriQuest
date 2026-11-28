-- NutriQuest (Kids Nutrition Learning App) - MySQL / MariaDB Schema
-- Compatible with MySQL 8.0+ and MariaDB 10.4+

CREATE DATABASE IF NOT EXISTS nutriquest_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE nutriquest_db;

-- 1. Users (minimal data collected for child privacy)
CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('child', 'admin') NOT NULL DEFAULT 'child',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Revoked JWT tokens (supports explicit logout/session invalidation)
CREATE TABLE IF NOT EXISTS revoked_tokens (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  token_hash CHAR(64) NOT NULL,
  user_id INT UNSIGNED NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_revoked_token_hash (token_hash),
  KEY idx_revoked_user (user_id),
  KEY idx_revoked_expires (expires_at),
  CONSTRAINT fk_revoked_tokens_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Food Categories
CREATE TABLE IF NOT EXISTS food_categories (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug VARCHAR(60) NOT NULL,
  name VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  role_in_body VARCHAR(255) NOT NULL,
  icon_key VARCHAR(30) NOT NULL DEFAULT 'leaf',
  color_theme VARCHAR(80) NOT NULL DEFAULT 'bg-[#e5f5d5] text-[#31743a]',
  image_url VARCHAR(500) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_food_categories_slug (slug),
  UNIQUE KEY uq_food_categories_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Food Items
CREATE TABLE IF NOT EXISTS food_items (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  category_id INT UNSIGNED NOT NULL,
  name VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  is_healthy_choice TINYINT(1) NOT NULL DEFAULT 1,
  serving_size VARCHAR(80) NULL,
  calories DECIMAL(6,1) UNSIGNED NULL,
  protein_g DECIMAL(5,1) UNSIGNED NULL,
  carbs_g DECIMAL(5,1) UNSIGNED NULL,
  fiber_g DECIMAL(5,1) UNSIGNED NULL,
  fat_g DECIMAL(5,1) UNSIGNED NULL,
  key_vitamins VARCHAR(255) NULL,
  nutritional_info TEXT NULL,
  image_url VARCHAR(500) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_food_items_cat_name (category_id, name),
  KEY idx_food_items_name (name),
  KEY idx_food_items_healthy (is_healthy_choice),
  CONSTRAINT fk_food_items_category
    FOREIGN KEY (category_id) REFERENCES food_categories (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Quizzes (supports progressive difficulty levels)
CREATE TABLE IF NOT EXISTS quizzes (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(150) NOT NULL,
  description TEXT NOT NULL,
  difficulty_level ENUM('easy', 'medium', 'hard') NOT NULL DEFAULT 'easy',
  category_id INT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_quizzes_title (title),
  KEY idx_quizzes_difficulty (difficulty_level),
  CONSTRAINT fk_quizzes_category
    FOREIGN KEY (category_id) REFERENCES food_categories (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Quiz Questions
CREATE TABLE IF NOT EXISTS quiz_questions (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  quiz_id INT UNSIGNED NOT NULL,
  category_id INT UNSIGNED NULL,
  food_category VARCHAR(100) NOT NULL,
  difficulty_level ENUM('easy', 'medium', 'hard') NOT NULL DEFAULT 'easy',
  question_text TEXT NOT NULL,
  option_a VARCHAR(255) NOT NULL,
  option_b VARCHAR(255) NOT NULL,
  option_c VARCHAR(255) NOT NULL,
  option_d VARCHAR(255) NULL,
  correct_option ENUM('A', 'B', 'C', 'D') NOT NULL,
  explanation TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_questions_quiz (quiz_id),
  KEY idx_questions_category (category_id),
  KEY idx_questions_difficulty (difficulty_level),
  CONSTRAINT fk_quiz_questions_quiz
    FOREIGN KEY (quiz_id) REFERENCES quizzes (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_quiz_questions_category
    FOREIGN KEY (category_id) REFERENCES food_categories (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Quiz Attempts
CREATE TABLE IF NOT EXISTS quiz_attempts (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  quiz_id INT UNSIGNED NOT NULL,
  score INT UNSIGNED NOT NULL,
  total_questions INT UNSIGNED NOT NULL,
  percentage DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  completed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_attempts_user_date (user_id, completed_at),
  KEY idx_attempts_quiz (quiz_id),
  CONSTRAINT fk_quiz_attempts_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_quiz_attempts_quiz
    FOREIGN KEY (quiz_id) REFERENCES quizzes (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Quiz Responses
CREATE TABLE IF NOT EXISTS quiz_responses (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  attempt_id INT UNSIGNED NOT NULL,
  question_id INT UNSIGNED NOT NULL,
  selected_option ENUM('A', 'B', 'C', 'D') NOT NULL,
  is_correct TINYINT(1) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_attempt_question (attempt_id, question_id),
  KEY idx_responses_question (question_id),
  CONSTRAINT fk_quiz_responses_attempt
    FOREIGN KEY (attempt_id) REFERENCES quiz_attempts (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_quiz_responses_question
    FOREIGN KEY (question_id) REFERENCES quiz_questions (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Educational Activities (Fun + Food Camps)
CREATE TABLE IF NOT EXISTS educational_activities (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(150) NOT NULL,
  description TEXT NOT NULL,
  instructions TEXT NOT NULL,
  category_id INT UNSIGNED NULL,
  category VARCHAR(100) NOT NULL,
  duration_minutes INT UNSIGNED NOT NULL DEFAULT 20,
  age_group VARCHAR(40) NOT NULL DEFAULT 'Ages 7-12',
  image_url VARCHAR(500) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_activities_title (title),
  KEY idx_activities_category (category_id),
  CONSTRAINT fk_activities_category
    FOREIGN KEY (category_id) REFERENCES food_categories (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Activity Completions (prevents duplicate activity completions per user)
CREATE TABLE IF NOT EXISTS activity_completions (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  activity_id INT UNSIGNED NOT NULL,
  completed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_user_activity (user_id, activity_id),
  KEY idx_activity_completions_activity (activity_id),
  CONSTRAINT fk_activity_completions_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_activity_completions_activity
    FOREIGN KEY (activity_id) REFERENCES educational_activities (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Learning Progress (summary record per user)
CREATE TABLE IF NOT EXISTS learning_progress (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  completed_activities INT UNSIGNED NOT NULL DEFAULT 0,
  completed_quizzes INT UNSIGNED NOT NULL DEFAULT 0,
  quiz_performance DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  best_quiz_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  learning_progress DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_learning_progress_user (user_id),
  CONSTRAINT fk_learning_progress_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
