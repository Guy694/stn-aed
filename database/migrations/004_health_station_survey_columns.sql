-- Health Station survey columns.
-- Run once on environments that already have the older `health_stations` table:
--   mysql -u <user> -p <database> < database/migrations/004_health_station_survey_columns.sql

SET NAMES utf8mb4;
SET time_zone = '+07:00';

DELIMITER //

CREATE PROCEDURE add_hs_column_if_missing(
  IN column_name VARCHAR(64),
  IN column_definition TEXT,
  IN after_column VARCHAR(64)
)
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'health_stations'
      AND COLUMN_NAME = column_name
  ) THEN
    SET @ddl = CONCAT(
      'ALTER TABLE `health_stations` ADD COLUMN ',
      column_definition,
      IF(after_column IS NULL OR after_column = '', '', CONCAT(' AFTER `', after_column, '`'))
    );
    PREPARE stmt FROM @ddl;
    EXECUTE stmt;
    DEALLOCATE PREPARE stmt;
  END IF;
END//

CREATE PROCEDURE add_hs_index_if_missing(
  IN index_name VARCHAR(64),
  IN index_definition TEXT
)
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'health_stations'
      AND INDEX_NAME = index_name
  ) THEN
    SET @ddl = CONCAT('ALTER TABLE `health_stations` ADD ', index_definition);
    PREPARE stmt FROM @ddl;
    EXECUTE stmt;
    DEALLOCATE PREPARE stmt;
  END IF;
END//

DELIMITER ;

CALL add_hs_column_if_missing('facility_code', '`facility_code` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT ''รหัสหน่วยบริการ''', 'id');
CALL add_hs_column_if_missing('service_unit_type', '`service_unit_type` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT ''ประเภทหน่วยบริการจากแบบสำรวจ''', 'station_name');
CALL add_hs_column_if_missing('is_pilot', '`is_pilot` tinyint(1) NOT NULL DEFAULT 0 COMMENT ''1=หน่วยนำร่องจากแบบสำรวจ''', 'station_type');
CALL add_hs_column_if_missing('bp_monitor_status', '`bp_monitor_status` enum(''unknown'',''working'',''broken'',''missing'') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT ''unknown'' COMMENT ''เครื่องวัดความดันดิจิทัล''', 'portable_equipment');
CALL add_hs_column_if_missing('dtx_status', '`dtx_status` enum(''unknown'',''working'',''broken'',''missing'') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT ''unknown'' COMMENT ''เครื่องตรวจน้ำตาลปลายนิ้ว''', 'has_bp_monitor');
CALL add_hs_column_if_missing('scale_status', '`scale_status` enum(''unknown'',''working'',''broken'',''missing'') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT ''unknown'' COMMENT ''เครื่องชั่งน้ำหนัก''', 'has_dtx');
CALL add_hs_column_if_missing('height_meter_status', '`height_meter_status` enum(''unknown'',''working'',''broken'',''missing'') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT ''unknown'' COMMENT ''เครื่องวัดส่วนสูง''', 'has_scale');
CALL add_hs_column_if_missing('has_height_meter', '`has_height_meter` tinyint(1) NOT NULL DEFAULT 0 COMMENT ''1=เครื่องวัดส่วนสูงใช้งานได้''', 'height_meter_status');
CALL add_hs_column_if_missing('waist_tape_status', '`waist_tape_status` enum(''unknown'',''working'',''broken'',''missing'') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT ''unknown'' COMMENT ''สายวัดรอบเอว''', 'has_height_meter');
CALL add_hs_column_if_missing('pulse_oximeter_status', '`pulse_oximeter_status` enum(''unknown'',''working'',''broken'',''missing'') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT ''unknown'' COMMENT ''เครื่องวัดออกซิเจนปลายนิ้ว''', 'has_waist_tape');
CALL add_hs_column_if_missing('has_pulse_oximeter', '`has_pulse_oximeter` tinyint(1) NOT NULL DEFAULT 0 COMMENT ''1=เครื่องวัดออกซิเจนปลายนิ้วใช้งานได้''', 'pulse_oximeter_status');
CALL add_hs_column_if_missing('telemedicine_device_status', '`telemedicine_device_status` enum(''unknown'',''working'',''broken'',''missing'') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT ''unknown'' COMMENT ''Tablet/Notebook สำหรับบันทึกข้อมูลหรือ Telemedicine''', 'has_pulse_oximeter');
CALL add_hs_column_if_missing('has_telemedicine_device', '`has_telemedicine_device` tinyint(1) NOT NULL DEFAULT 0 COMMENT ''1=Tablet/Notebook ใช้งานได้''', 'telemedicine_device_status');
CALL add_hs_column_if_missing('id_card_reader_status', '`id_card_reader_status` enum(''unknown'',''working'',''broken'',''missing'') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT ''unknown'' COMMENT ''เครื่องอ่านบัตรประชาชน''', 'has_telemedicine_device');
CALL add_hs_column_if_missing('has_id_card_reader', '`has_id_card_reader` tinyint(1) NOT NULL DEFAULT 0 COMMENT ''1=เครื่องอ่านบัตรประชาชนใช้งานได้''', 'id_card_reader_status');
CALL add_hs_column_if_missing('internet_status', '`internet_status` enum(''unknown'',''working'',''broken'',''missing'') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT ''unknown'' COMMENT ''Internet SIM หรือ Wi-Fi''', 'has_id_card_reader');
CALL add_hs_column_if_missing('has_internet', '`has_internet` tinyint(1) NOT NULL DEFAULT 0 COMMENT ''1=Internet SIM หรือ Wi-Fi ใช้งานได้''', 'internet_status');
CALL add_hs_column_if_missing('surveyor', '`surveyor` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT ''ผู้สำรวจ''', 'lon');
CALL add_hs_column_if_missing('surveyed_at', '`surveyed_at` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT ''วันที่สำรวจตามชีต''', 'surveyor');

UPDATE `health_stations`
SET
  `bp_monitor_status` = CASE WHEN `has_bp_monitor` = 1 THEN 'working' ELSE `bp_monitor_status` END,
  `dtx_status` = CASE WHEN `has_dtx` = 1 THEN 'working' ELSE `dtx_status` END,
  `scale_status` = CASE WHEN `has_scale` = 1 THEN 'working' ELSE `scale_status` END,
  `waist_tape_status` = CASE WHEN `has_waist_tape` = 1 THEN 'working' ELSE `waist_tape_status` END;

CALL add_hs_index_if_missing('uk_hs_facility_code', 'UNIQUE KEY `uk_hs_facility_code` (`facility_code`)');
CALL add_hs_index_if_missing('idx_hs_pilot', 'KEY `idx_hs_pilot` (`is_pilot`)');

DROP PROCEDURE add_hs_column_if_missing;
DROP PROCEDURE add_hs_index_if_missing;
