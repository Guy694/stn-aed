SET NAMES utf8mb4;

SET time_zone = '+07:00';

SET @new_facility_column := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'facility_id') = 0;
SET @sql := IF(@new_facility_column, 'ALTER TABLE users ADD COLUMN facility_id INT NULL', 'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @needs_change := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'aed_reports' AND COLUMN_NAME = 'reporter_user_id') = 0;
SET @sql := IF(@needs_change, 'ALTER TABLE aed_reports ADD COLUMN reporter_user_id INT NULL', 'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @needs_change := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'aed_reports' AND COLUMN_NAME = 'reporter_facility_id') = 0;
SET @sql := IF(@needs_change, 'ALTER TABLE aed_reports ADD COLUMN reporter_facility_id INT NULL', 'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @needs_change := (SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND INDEX_NAME = 'idx_users_facility') = 0;
SET @sql := IF(@needs_change, 'ALTER TABLE users ADD INDEX idx_users_facility (facility_id)', 'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @needs_change := (SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'aed_reports' AND INDEX_NAME = 'idx_aed_reports_aed_status') = 0;
SET @sql := IF(@needs_change, 'ALTER TABLE aed_reports ADD INDEX idx_aed_reports_aed_status (aed_id, status)', 'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @needs_change := (SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'aed_reports' AND INDEX_NAME = 'idx_aed_reports_facility') = 0;
SET @sql := IF(@needs_change, 'ALTER TABLE aed_reports ADD INDEX idx_aed_reports_facility (reporter_facility_id)', 'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @needs_change := (SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'aed_reports' AND INDEX_NAME = 'idx_aed_reports_created') = 0;
SET @sql := IF(@needs_change, 'ALTER TABLE aed_reports ADD INDEX idx_aed_reports_created (created_at)', 'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- On replay, preserve manual assignments (including deliberate clears).
UPDATE users u
JOIN (
  SELECT user_id, MAX(id) AS id
  FROM staff_registration_requests
  WHERE status = 'approved' AND user_id IS NOT NULL
  GROUP BY user_id
) latest ON latest.user_id = u.id
JOIN staff_registration_requests r ON r.id = latest.id
JOIN (
  SELECT CAST(TRIM(name) AS BINARY) AS exact_name, MIN(id) AS id
  FROM health_facilities
  WHERE is_active = 1 AND TRIM(name) <> ''
  GROUP BY CAST(TRIM(name) AS BINARY)
  HAVING COUNT(*) = 1
) f ON f.exact_name = CAST(TRIM(r.facility_name) AS BINARY)
SET u.facility_id = f.id
WHERE @new_facility_column AND u.facility_id IS NULL;
