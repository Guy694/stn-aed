-- Adds ThaID login binding columns.
-- Run once after existing runtime migrations:
--   mysql -u <user> -p <database> < database/migrations/005_thaid_login.sql

SET NAMES utf8mb4;
SET time_zone = '+07:00';

SET @reg_thaid_exists := (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'staff_registration_requests'
    AND COLUMN_NAME = 'thaid_pid'
);
SET @sql := IF(
  @reg_thaid_exists = 0,
  'ALTER TABLE `staff_registration_requests` ADD COLUMN `thaid_pid` VARCHAR(13) NULL AFTER `line_user_id`',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @reg_thaid_index_exists := (
  SELECT COUNT(*)
  FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'staff_registration_requests'
    AND INDEX_NAME = 'idx_thaid_pid'
);
SET @sql := IF(
  @reg_thaid_index_exists = 0,
  'ALTER TABLE `staff_registration_requests` ADD INDEX `idx_thaid_pid` (`thaid_pid`)',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @users_table_exists := (
  SELECT COUNT(*)
  FROM information_schema.TABLES
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'users'
);
SET @user_thaid_exists := (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'users'
    AND COLUMN_NAME = 'thaid_pid'
);
SET @user_line_exists := (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'users'
    AND COLUMN_NAME = 'line_user_id'
);
SET @sql := IF(
  @users_table_exists > 0 AND @user_thaid_exists = 0 AND @user_line_exists > 0,
  'ALTER TABLE `users` ADD COLUMN `thaid_pid` VARCHAR(13) NULL AFTER `line_user_id`',
  IF(
    @users_table_exists > 0 AND @user_thaid_exists = 0,
    'ALTER TABLE `users` ADD COLUMN `thaid_pid` VARCHAR(13) NULL AFTER `full_name`',
    'SELECT 1'
  )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @user_thaid_index_exists := (
  SELECT COUNT(*)
  FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'users'
    AND INDEX_NAME = 'uq_users_thaid_pid'
);
SET @sql := IF(
  @users_table_exists > 0 AND @user_thaid_index_exists = 0,
  'ALTER TABLE `users` ADD UNIQUE KEY `uq_users_thaid_pid` (`thaid_pid`)',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
