-- Dental unit inventory schema and seed data.
-- Source: แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569
-- Source URL: https://docs.google.com/spreadsheets/d/e/2PACX-1vRv-LM9KvtEDdJ0Wm76G9aoFjC8sWU3M7Xi5mjQ_1nVMxBJlSvbf0H3zwxmRS8Ydj_mop1SCrvRR-zP
-- Sheets: เมืองสตูล, ควนโดน, ควนกาหลง, ละงู, มะนัง, ท่าแพ, ทุ่งหว้า
-- Import behavior: create tables when missing, then upsert rows by source_sheet + seq_no.

SET NAMES utf8mb4;
SET time_zone = '+07:00';
START TRANSACTION;

CREATE TABLE IF NOT EXISTS `dental_units` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `survey_year` smallint unsigned NOT NULL DEFAULT 2569,
  `source_sheet` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569',
  `source_note` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT 'ข้อมูล ณ วันที่ 29 เมษายน 2569',
  `seq_no` int unsigned DEFAULT NULL,
  `facility_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'รพ.สต./หน่วยบริการ',
  `district_name` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT 'เมืองสตูล',
  `tambon_name` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `fixed_dental_staff` tinyint(1) NOT NULL DEFAULT 0 COMMENT 'มีทันตบุคลากรประจำ',
  `fixed_dental_staff_count` int unsigned NOT NULL DEFAULT 0,
  `fixed_dental_staff_names` text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `rotating_dental_staff_schedule` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `rotating_dental_staff_names` text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `dental_services` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'บริการทันตกรรม เช่น อุด/ขูด/ถอน',
  `dental_unit_count` int unsigned NOT NULL DEFAULT 0,
  `unit_age_text` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `ready_unit_count` int unsigned DEFAULT NULL,
  `repair_unit_count` int unsigned DEFAULT NULL,
  `broken_unit_count` int unsigned DEFAULT NULL,
  `procurement_note` text COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'จำนวน/รายละเอียดที่ต้องการจัดซื้อ รื้อถอน หรืออื่นๆ',
  `service_days` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `avg_patients_per_day` int unsigned DEFAULT NULL,
  `avg_patients_per_month` int unsigned DEFAULT NULL,
  `lat` decimal(10,7) DEFAULT NULL,
  `lon` decimal(10,7) DEFAULT NULL,
  `status` tinyint(1) NOT NULL DEFAULT 1 COMMENT '1=เปิดให้บริการ/ใช้งาน, 0=ไม่เปิดให้บริการ',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_dental_units_source_seq` (`source_sheet`, `seq_no`),
  KEY `idx_dental_units_district` (`district_name`),
  KEY `idx_dental_units_tambon` (`tambon_name`),
  KEY `idx_dental_units_location` (`lat`, `lon`),
  KEY `idx_dental_units_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='ข้อมูลสำรวจครุภัณฑ์ยูนิตทันตกรรม';

CREATE TABLE IF NOT EXISTS `dental_unit_reports` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `dental_unit_id` bigint unsigned NOT NULL,
  `reporter_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `reporter_phone` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `report_type` enum('damaged','maintenance','battery','missing','other') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'other',
  `description` text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('pending','in_progress','resolved') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `admin_note` text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `notified_at` timestamp NULL DEFAULT NULL,
  `resolved_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_dental_unit_reports_unit` (`dental_unit_id`),
  KEY `idx_dental_unit_reports_status` (`status`),
  CONSTRAINT `fk_dental_unit_reports_unit`
    FOREIGN KEY (`dental_unit_id`) REFERENCES `dental_units` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='รายงานปัญหา/แจ้งซ่อมยูนิตทันตกรรม';

INSERT INTO `dental_units` (
  `survey_year`, `source_sheet`, `source_note`, `seq_no`,
  `facility_name`, `district_name`, `tambon_name`,
  `fixed_dental_staff`, `fixed_dental_staff_count`, `fixed_dental_staff_names`,
  `rotating_dental_staff_schedule`, `rotating_dental_staff_names`,
  `dental_services`, `dental_unit_count`, `unit_age_text`,
  `ready_unit_count`, `repair_unit_count`, `broken_unit_count`,
  `procurement_note`, `service_days`, `avg_patients_per_day`,
  `avg_patients_per_month`, `lat`, `lon`, `status`
) VALUES
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569', 'ข้อมูล ณ วันที่ 29 เมษายน 2569', 1,
  'บ้านปาเต๊ะ', 'เมืองสตูล', NULL,
  0, 0, NULL,
  '4 วัน/เดือน', NULL,
  'ถอน', 1, NULL,
  NULL, NULL, NULL,
  NULL, 'ทุกวันจันทร์', 8,
  32, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569', 'ข้อมูล ณ วันที่ 29 เมษายน 2569', 2,
  'บ้านวังพะเนียด', 'เมืองสตูล', NULL,
  0, 0, NULL,
  '2 วัน/เดือน', NULL,
  'ขูด/ถอน', 1, NULL,
  NULL, NULL, NULL,
  NULL, 'วันศุกร์ สัปดาห์ที่ 1 และ 3 ของเดือน', 8,
  16, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569', 'ข้อมูล ณ วันที่ 29 เมษายน 2569', 3,
  'บ้านควน 1', 'เมืองสตูล', NULL,
  0, 0, NULL,
  '4 วัน/เดือน', NULL,
  'ถอน', 1, NULL,
  NULL, NULL, NULL,
  NULL, 'ทุกวันพุธ', 8,
  32, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569', 'ข้อมูล ณ วันที่ 29 เมษายน 2569', 4,
  'บ้านทุ่ง', 'เมืองสตูล', NULL,
  0, 0, NULL,
  '4 วัน/เดือน', NULL,
  'ขูด/ถอน', 1, NULL,
  NULL, NULL, NULL,
  NULL, 'ทุกวันอังคาร', 6,
  24, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569', 'ข้อมูล ณ วันที่ 29 เมษายน 2569', 5,
  'บ้านใหม่', 'เมืองสตูล', NULL,
  0, 0, NULL,
  '4 วัน/เดือน', NULL,
  'ถอน', 1, NULL,
  NULL, NULL, NULL,
  NULL, 'ทุกวันพุธ', 8,
  32, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569', 'ข้อมูล ณ วันที่ 29 เมษายน 2569', 6,
  'ปูยู', 'เมืองสตูล', NULL,
  0, 0, NULL,
  'ไม่มี', NULL,
  'ไม่มี ส่งต่อ ไปยัง รพ.สตูล / ตำมะลัง', 0, NULL,
  NULL, NULL, NULL,
  NULL, NULL, NULL,
  NULL, NULL, NULL, 0
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569', 'ข้อมูล ณ วันที่ 29 เมษายน 2569', 7,
  'เจ๊ะบิลัง', 'เมืองสตูล', NULL,
  0, 0, NULL,
  '4 วัน/เดือน', NULL,
  'อุด/ขูด/ถอน', 2, NULL,
  NULL, NULL, NULL,
  NULL, 'ทุกวันพุธ', 20,
  80, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569', 'ข้อมูล ณ วันที่ 29 เมษายน 2569', 8,
  'ฉลุง', 'เมืองสตูล', NULL,
  0, 0, NULL,
  '8 วัน/เดือน', NULL,
  'ถอน', 2, NULL,
  NULL, NULL, NULL,
  NULL, 'ทุกวันจันทร์ และพฤหัสบดี', 15,
  60, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569', 'ข้อมูล ณ วันที่ 29 เมษายน 2569', 9,
  'ตำมะลัง', 'เมืองสตูล', NULL,
  0, 0, NULL,
  '4 วัน/เดือน', NULL,
  'ถอน', 1, NULL,
  NULL, NULL, NULL,
  NULL, 'ทุกวันพฤหัสบดี', 12,
  48, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569', 'ข้อมูล ณ วันที่ 29 เมษายน 2569', 10,
  'เกาะยาว', 'เมืองสตูล', NULL,
  0, 0, NULL,
  'ไม่มี', NULL,
  'ไม่มี ส่งต่อ ไปยัง รพ.สตูล / ตำมะลัง', 0, NULL,
  NULL, NULL, NULL,
  NULL, NULL, NULL,
  NULL, NULL, NULL, 0
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569', 'ข้อมูล ณ วันที่ 29 เมษายน 2569', 11,
  'คลองขุด', 'เมืองสตูล', NULL,
  0, 0, NULL,
  'ไม่มี', NULL,
  NULL, 1, NULL,
  NULL, NULL, NULL,
  NULL, NULL, NULL,
  NULL, NULL, NULL, 0
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569', 'ข้อมูล ณ วันที่ 29 เมษายน 2569', 12,
  'ตันหยงโป', 'เมืองสตูล', NULL,
  0, 0, NULL,
  'ไม่มี', NULL,
  'ไม่มี ส่งต่อ ไปยัง เจ๊ะบิลัง / ควนขัน', 0, NULL,
  NULL, NULL, NULL,
  NULL, NULL, NULL,
  NULL, NULL, NULL, 0
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569', 'ข้อมูล ณ วันที่ 29 เมษายน 2569', 13,
  'บ้านควน 2', 'เมืองสตูล', NULL,
  0, 0, NULL,
  '4 วัน/เดือน', NULL,
  'อุด/ขูด/ถอน', 1, NULL,
  NULL, NULL, NULL,
  NULL, 'ทุกวันอังคาร', 15,
  60, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569', 'ข้อมูล ณ วันที่ 29 เมษายน 2569', 14,
  'เกาะสาหร่าย', 'เมืองสตูล', NULL,
  0, 0, NULL,
  'ไม่มี', NULL,
  NULL, 0, NULL,
  NULL, NULL, NULL,
  NULL, NULL, NULL,
  NULL, NULL, NULL, 0
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569', 'ข้อมูล ณ วันที่ 29 เมษายน 2569', 15,
  'ตันหยงกลิง', 'เมืองสตูล', NULL,
  0, 0, NULL,
  'ไม่มี', NULL,
  NULL, 0, NULL,
  NULL, NULL, NULL,
  NULL, NULL, NULL,
  NULL, NULL, NULL, 0
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569', 'ข้อมูล ณ วันที่ 29 เมษายน 2569', 16,
  'คลองขุด(สาขา)', 'เมืองสตูล', NULL,
  0, 0, NULL,
  'ไม่มี', NULL,
  NULL, 0, NULL,
  NULL, NULL, NULL,
  NULL, NULL, NULL,
  NULL, NULL, NULL, 0
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569', 'ข้อมูล ณ วันที่ 29 เมษายน 2569', 17,
  'ควนขัน', 'เมืองสตูล', NULL,
  0, 0, NULL,
  '4 วัน/เดือน', NULL,
  'ขูด/ถอน', 1, NULL,
  NULL, NULL, NULL,
  NULL, 'ทุกวันอังคาร', 10,
  40, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569', 'ข้อมูล ณ วันที่ 29 เมษายน 2569', 18,
  'หลีเป๊ะ', 'เมืองสตูล', NULL,
  0, 0, NULL,
  'ปีละ 2 ครั้ง ครั้งละ 3 วัน', NULL,
  'ขูด/ถอน', 1, NULL,
  NULL, NULL, NULL,
  NULL, NULL, NULL,
  NULL, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569', 'ข้อมูล ณ วันที่ 29 เมษายน 2569', 19,
  'pcu พิมาน1', 'เมืองสตูล', NULL,
  0, 0, NULL,
  '12 วัน/เดือน', NULL,
  'อุด/ขูด/ถอน', 1, NULL,
  NULL, NULL, NULL,
  NULL, 'ทุกวันพุธ และศุกร์', 10,
  80, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569', 'ข้อมูล ณ วันที่ 29 เมษายน 2569', 20,
  'pcu พิมาน2', 'เมืองสตูล', NULL,
  0, 0, NULL,
  'ไม่มี', NULL,
  NULL, 0, NULL,
  NULL, NULL, NULL,
  NULL, NULL, NULL,
  NULL, NULL, NULL, 0
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ควนโดน', 'ข้อมูล ณ วันที่ 30 เมษายน 2569', 1,
  'ควนโดน', 'ควนโดน', NULL,
  1, 1, 'นางสาวยุภาดา ดวงตา',
  NULL, NULL,
  'อุดฟัน ถอนฟัน ขูดหินปูน', 1, '10',
  1, NULL, NULL,
  'ให้บริการอุดฟัน ไม่ได้ เนื่องจากสายสำหรับกรอฟันเสีย', '(อังคาร ANC ) พุธ พฤหัส', 5,
  20, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ควนโดน', 'ข้อมูล ณ วันที่ 30 เมษายน 2569', 2,
  'ย่านซื่อ', 'ควนโดน', NULL,
  1, 1, 'นางสาวซามซูรี จิจาย',
  NULL, NULL,
  'อุดฟัน ถอนฟัน ขูดหินปูน', 1, '10',
  1, NULL, NULL,
  'ด้ามกรอ ลมน้อย1เส้น', 'จันทร์-ศุกร์', 6,
  70, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ควนโดน', 'ข้อมูล ณ วันที่ 30 เมษายน 2569', 3,
  'วังประจัน', 'ควนโดน', NULL,
  1, 1, 'นางสาวเรวดี บูอิตำ',
  NULL, NULL,
  'อุดฟัน ถอนฟัน ขูดหินปูน', 1, '6',
  1, NULL, NULL,
  'ด้ามกรอ เร็วและช้า', 'อังคาร พฤหัส', 8,
  60, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ควนโดน', 'ข้อมูล ณ วันที่ 30 เมษายน 2569', 4,
  'กูบังปะโหลด', 'ควนโดน', NULL,
  0, 0, NULL,
  NULL, NULL,
  'ไม่มียูนิต', 0, NULL,
  NULL, NULL, NULL,
  'ไม่มีห้องทันตกรรมและพื้นที่', NULL, NULL,
  NULL, NULL, NULL, 0
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ควนกาหลง', 'ข้อมูลวันที่ 30/04/69', 1,
  'ควนกาหลง', 'ควนกาหลง', NULL,
  1, 1, 'นางสาวไมสาเราห์ สารดี',
  NULL, NULL,
  'อุด ขูด ถอน', 1, '3+',
  1, NULL, NULL,
  NULL, 'อังคาร พุธ หัส ศุกร์', 7,
  112, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ควนกาหลง', 'ข้อมูลวันที่ 30/04/69', 2,
  'กะทูน-พิปูนล้นเกล้า', 'ควนกาหลง', NULL,
  1, 1, 'นางสาวอามีนา ยะรินทร์',
  NULL, NULL,
  'อุด ขูด ถอน', 1, '12+',
  1, NULL, NULL,
  NULL, 'อังคาร พุธ พฤหัส', 5,
  60, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ควนกาหลง', 'ข้อมูลวันที่ 30/04/69', 3,
  'เหนือคลอง', 'ควนกาหลง', NULL,
  0, 0, NULL,
  'อังคารที่ 2 ของเดือน', 'น.ส.วิภาดา รอเกตุ',
  NULL, 1, '7+',
  NULL, 1, NULL,
  'ไฟที่รพ.สต.ไม่พอ ไม่สามารถเปิดใช้งานยูนิตทันตกรรมได้ จึงไม่ได้ใช้งานเป็นเวลานานเกิน3 ปี', NULL, NULL,
  NULL, NULL, NULL, 0
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ควนกาหลง', 'ข้อมูลวันที่ 30/04/69', 4,
  'ทุ่งนุ้ย', 'ควนกาหลง', NULL,
  1, 1, 'นางมาริยา หาดดี',
  NULL, NULL,
  'อุด ขูด ถอน', 1, '20+',
  1, NULL, NULL,
  NULL, 'จันทร์-ศุกร์', 7,
  140, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ควนกาหลง', 'ข้อมูลวันที่ 30/04/69', 5,
  'ควนบ่อทอง', 'ควนกาหลง', NULL,
  0, 0, NULL,
  'ทุกวัันพุธ และอังคารที่ 2 ของเดือน', 'น.ส.มะลิวรรณ นาฮูดา',
  NULL, 0, NULL,
  NULL, NULL, NULL,
  NULL, NULL, NULL,
  NULL, NULL, NULL, 0
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ควนกาหลง', 'ข้อมูลวันที่ 30/04/69', 6,
  'บ้านผัง 34', 'ควนกาหลง', NULL,
  0, 0, NULL,
  'ทุกวันจันทร์ และอังคารที่ 2และ3 ของเดือน', 'นางยุพิน จันทะโร',
  NULL, 1, '5+',
  NULL, 1, NULL,
  'รอซ่อมแอร์คอมเพรสเซอร์', NULL, NULL,
  NULL, NULL, NULL, 0
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ควนกาหลง', 'ข้อมูลวันที่ 30/04/69', 7,
  'อุใดเจริญ', 'ควนกาหลง', NULL,
  1, 1, 'นายซัลมาน แวโต',
  NULL, NULL,
  'อุด ขูด ถอน', 1, '20+',
  1, NULL, NULL,
  'ยูนิตเก่าสภาพชำรุด ใช้งานได้ไม่ดี ควรซื้อใหม่ (ยูนิตได้รับบริจาคจากคณะทันตะ มอ. มานานเกิน 20ปี) สภาพการใช้งาน 60%', 'จันทร์ - พฤหัส', 5,
  80, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ละงู', 'ข้อมูล ณ วันที่ 1 พฤษภาคม 2569 ขาดข้อมูลจากรพ.สต.น้ำผุด', 1,
  'ละงู', 'ละงู', NULL,
  1, 1, 'น.ส.กูวรรณ์นิสา สตอหลง',
  NULL, NULL,
  'ขูดหินน้ำลาย ถอนฟัน', 1, '2 ปี 4 เดือน+รับบริจาคมาจาก ม.มหิดล',
  1, NULL, NULL,
  NULL, 'จันทร์ พุธ', 7,
  28, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ละงู', 'ข้อมูล ณ วันที่ 1 พฤษภาคม 2569 ขาดข้อมูลจากรพ.สต.น้ำผุด', 2,
  'ในเมือง', 'ละงู', NULL,
  1, 1, 'นส.ฟารีดา หีมสน',
  NULL, NULL,
  'ขูดหินน้ำลาย ถอนฟัน', 1, NULL,
  NULL, NULL, 1,
  NULL, NULL, NULL,
  NULL, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ละงู', 'ข้อมูล ณ วันที่ 1 พฤษภาคม 2569 ขาดข้อมูลจากรพ.สต.น้ำผุด', 3,
  'ปากน้ำ', 'ละงู', NULL,
  0, 0, NULL,
  'ทุกวันจันทร์ของเดือน', 'น.ส.หัสนา สุขสง่า',
  'ขูดหินน้ำลาย ถอนฟัน', 1, NULL,
  NULL, NULL, 1,
  'ควรจัดซื้อใหม่1ตัว', 'จันทร์', 8,
  NULL, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ละงู', 'ข้อมูล ณ วันที่ 1 พฤษภาคม 2569 ขาดข้อมูลจากรพ.สต.น้ำผุด', 4,
  'น้ำผุด', 'ละงู', NULL,
  1, 0, NULL,
  NULL, NULL,
  NULL, 1, NULL,
  1, NULL, NULL,
  NULL, NULL, NULL,
  NULL, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ละงู', 'ข้อมูล ณ วันที่ 1 พฤษภาคม 2569 ขาดข้อมูลจากรพ.สต.น้ำผุด', 5,
  'เขาขาว', 'ละงู', NULL,
  1, 1, 'นายสันติชัย เข่งเงิน',
  NULL, NULL,
  'ขูดหินน้ำลาย ถอนฟัน', 2, '10 ปี 7 เดือน',
  1, NULL, 1,
  'จะรื้อออก 1 ตัว แต่ไม่มีงบสำหรับรื้อถอน (ของรพ.ละงู)', 'จันทร์ พุธ (พฤหัสบดี ANC)', 7,
  28, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ละงู', 'ข้อมูล ณ วันที่ 1 พฤษภาคม 2569 ขาดข้อมูลจากรพ.สต.น้ำผุด', 6,
  'แหลมสน', 'ละงู', NULL,
  0, 0, NULL,
  'ทุกวันพฤหัสบดีของเดือน', 'นางสาว นุรรัยมีย์ แยบคาย',
  'ขูดหินน้ำลาย ถอนฟัน', 1, '12 ปี 4 เดือน',
  1, NULL, NULL,
  NULL, 'พฤหัสบดี', 10,
  29, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ละงู', 'ข้อมูล ณ วันที่ 1 พฤษภาคม 2569 ขาดข้อมูลจากรพ.สต.น้ำผุด', 7,
  'ห้วยไทร', 'ละงู', NULL,
  1, 1, 'น.ส.ซาย่า มังกะลู',
  NULL, NULL,
  'ไม่ได้ให้บริการเนื่องจากไม่มียูนิต', 1, '5ปี รับบริจาคมาจาก มอ.หาดใหญ่',
  NULL, NULL, 1,
  'กำลังจัดซื้อยูนิตใหม่1ตัว และต้องทำห้องทันตกรรมใหม่', NULL, NULL,
  NULL, NULL, NULL, 0
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ละงู', 'ข้อมูล ณ วันที่ 1 พฤษภาคม 2569 ขาดข้อมูลจากรพ.สต.น้ำผุด', 8,
  'pcu กำแพง', 'ละงู', NULL,
  0, 1, 'น.ส.ทิราภรณ์ ทองรักษา',
  'ทุกวัน', 'หลายคน',
  'ขูดหินน้ำลาย,อุดฟัน,ถอนฟัน', 2, '3 ปี และ 4 ปี',
  2, NULL, NULL,
  NULL, 'จันทร์ - ศุกร์', 17,
  245, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ละงู', 'ข้อมูล ณ วันที่ 1 พฤษภาคม 2569 ขาดข้อมูลจากรพ.สต.น้ำผุด', 9,
  'บ่อเจ็ดลูก', 'ละงู', NULL,
  0, 0, NULL,
  NULL, NULL,
  NULL, 0, NULL,
  NULL, NULL, NULL,
  NULL, NULL, NULL,
  NULL, NULL, NULL, 0
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ละงู', 'ข้อมูล ณ วันที่ 1 พฤษภาคม 2569 ขาดข้อมูลจากรพ.สต.น้ำผุด', 10,
  'ทุ่งไหม้', 'ละงู', NULL,
  0, 0, NULL,
  NULL, NULL,
  NULL, 0, NULL,
  NULL, NULL, NULL,
  NULL, NULL, NULL,
  NULL, NULL, NULL, 0
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ละงู', 'ข้อมูล ณ วันที่ 1 พฤษภาคม 2569 ขาดข้อมูลจากรพ.สต.น้ำผุด', 11,
  'ตันหยงละไน้', 'ละงู', NULL,
  0, 0, NULL,
  NULL, NULL,
  NULL, 0, NULL,
  NULL, NULL, NULL,
  NULL, NULL, NULL,
  NULL, NULL, NULL, 0
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - มะนัง', 'ข้อมูล ณ วันที่ 1 พฤษภาคม 2569', 1,
  'ปาล์มพัฒนา', 'มะนัง', NULL,
  1, 1, 'นางสาวดารีย๊ะ โต๊ะดอล๊ะ',
  NULL, NULL,
  NULL, 1, NULL,
  NULL, 1, NULL,
  'ค่าซ่อมแพงขึ้นเรื่อยๆทุกปี / อะไหล่หายากเนื่องเป็นรุ่นเก่า / ***แผนของบผู้ตรวจเพื่อจัดซื้อ***', NULL, NULL,
  NULL, NULL, NULL, 0
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - มะนัง', 'ข้อมูล ณ วันที่ 1 พฤษภาคม 2569', 2,
  'บ้านมะนัง', 'มะนัง', NULL,
  1, 1, 'นางสาวมารีญา หลีเยาว์',
  NULL, NULL,
  'ขูด อุด ถอน', 1, '3',
  1, NULL, NULL,
  NULL, 'อังคาร-พุธ', 6,
  48, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - มะนัง', 'ข้อมูล ณ วันที่ 1 พฤษภาคม 2569', 3,
  'ผัง50', 'มะนัง', NULL,
  1, 1, 'นางกอบกุล คงหวัง',
  NULL, NULL,
  'ขูด อุด ถอน', 1, '10',
  1, NULL, NULL,
  NULL, 'จันทร์-อังคาร-พุธ', 4,
  48, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - มะนัง', 'ข้อมูล ณ วันที่ 1 พฤษภาคม 2569', 4,
  'สอน.เฉลิมพระเกียรติ', 'มะนัง', NULL,
  0, 0, NULL,
  NULL, NULL,
  NULL, 1, '15+',
  NULL, NULL, 1,
  'โอนย้ายไป อปท ชำรุด กำลังจัดซื้อตัวใหม่ให้', NULL, NULL,
  NULL, NULL, NULL, 0
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ท่าแพ', 'ข้อมูล ณ วันที่ 30 เมษายน 2569', 1,
  'ท่าเรือ', 'ท่าแพ', NULL,
  1, 1, 'นางคคนัมพร หมีนคลาน',
  NULL, NULL,
  'อุด ขูด ถอน', 2, '3',
  1, NULL, 1,
  'รอจำหน่าย', 'อังคาร-พุธ', 8,
  50, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ท่าแพ', 'ข้อมูล ณ วันที่ 30 เมษายน 2569', 2,
  'แประ', 'ท่าแพ', NULL,
  1, 1, 'นางสาวอัสมา มาราสา',
  NULL, NULL,
  'อุด ขูด ถอน', 1, '5',
  1, NULL, NULL,
  NULL, 'อังคาร-พุธ', 10,
  60, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ท่าแพ', 'ข้อมูล ณ วันที่ 30 เมษายน 2569', 3,
  'สาคร', 'ท่าแพ', NULL,
  1, 1, 'นางสาวญามีล๊ะ หลงสมัน',
  NULL, NULL,
  'อุด ขูด ถอน', 1, '13',
  NULL, NULL, NULL,
  'เปลี่ยนอะไหล่ ระบบน้ำ ระบบลม', 'อังคาร-พุธ', 6,
  36, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ท่าแพ', 'ข้อมูล ณ วันที่ 30 เมษายน 2569', 4,
  'บ้านทางยาง', 'ท่าแพ', NULL,
  1, 1, 'นางสาวอวัสดา เส็มเภอ',
  NULL, NULL,
  'อุด ขูด ถอน', 1, '9',
  1, NULL, NULL,
  'Triple syring มีปัญหา', 'อังคาร-พุธ', 8,
  30, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ท่าแพ', 'ข้อมูล ณ วันที่ 30 เมษายน 2569', 5,
  'แประใต้', 'ท่าแพ', NULL,
  1, 1, 'นางสาวอัสนาบิล โตะเขียว',
  NULL, NULL,
  'อุด ขูด ถอน', 2, '5',
  1, NULL, 1,
  'รอจำหน่าย', 'อังคาร-พุธ', 8,
  40, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ทุ่งหว้า', 'ข้อมูล ณ วันที่ 30 เมษายน 2569', 1,
  'ทุ่งดินลุ่ม', 'ทุ่งหว้า', NULL,
  1, 1, 'นางสาวโรซีต้า ด่วนข้อง',
  '2 วัน/สัปดาห์ 10 วัน/เดือน', NULL,
  'อุด/ขูด/ถอน', 1, '9',
  1, NULL, NULL,
  'มีปัญหาระบบน้ำบ้วนปาก แก้ปัญหาโดยใช้น้ำถัง', 'จันทร์ / พุธ', 6,
  50, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ทุ่งหว้า', 'ข้อมูล ณ วันที่ 30 เมษายน 2569', 2,
  'เขาแดง', 'ทุ่งหว้า', NULL,
  0, 0, NULL,
  '2 วัน /เดือน', 'โรซีต้า ด่วนข้อง',
  'ขูด/ถอน', 1, '2',
  1, NULL, NULL,
  NULL, 'อังคาร ที่ 1 และ 4 ของเดือน', 5,
  13, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ทุ่งหว้า', 'ข้อมูล ณ วันที่ 30 เมษายน 2569', 3,
  'นาทอน', 'ทุ่งหว้า', NULL,
  0, 0, NULL,
  '1 วัน/ สัปดาห์ 5 วัน/เดือน', 'โรวีนา หมาดบากา',
  'ขูด/ถอน', 1, '2',
  1, NULL, NULL,
  NULL, 'พุธ', 7,
  25, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ทุ่งหว้า', 'ข้อมูล ณ วันที่ 30 เมษายน 2569', 4,
  'คีรีวง', 'ทุ่งหว้า', NULL,
  0, 0, NULL,
  '1วัน/ สัปดาห์ 5 วัน/เดือน', 'โรวีนา หมาดบากา',
  'ถอน', 1, '10 ปี +รับต่อมาจากโรงพยาบาล',
  1, NULL, NULL,
  'มีปัญหาระบบน้ำบ้วนปาก แก้ปัญหาโดยใช้น้ำถัง', 'พฤหัสบดี', 5,
  18, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ทุ่งหว้า', 'ข้อมูล ณ วันที่ 30 เมษายน 2569', 5,
  'วังตง', 'ทุ่งหว้า', NULL,
  1, 1, 'นางสาวยูวรี แกสมาน',
  '2 วัน/สัปดาห์ 10 วัน/เดือน', NULL,
  'ขูด/ถอน', 1, '10 ปี +รับต่อมาจากโรงพยาบาล',
  1, NULL, NULL,
  'ไฟไม่ค่อยสว่าง', 'จันทร์ พุธ', 8,
  40, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ทุ่งหว้า', 'ข้อมูล ณ วันที่ 30 เมษายน 2569', 6,
  'ขอนคลาน', 'ทุ่งหว้า', NULL,
  1, 1, 'นางสาวนูรีบ๊ะ หลังเศษ',
  '3 วัน/สัปดาห์ 15 วัน/เดือน', NULL,
  'ขูด/ถอน', 1, '2',
  1, NULL, NULL,
  NULL, 'จันทร์ อังคาร (พุธ ANC)', 5,
  28, NULL, NULL, 1
),
(
  2569, 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ทุ่งหว้า', 'ข้อมูล ณ วันที่ 30 เมษายน 2569', 7,
  'ทุุ่งบุหลัง', 'ทุ่งหว้า', NULL,
  0, 0, NULL,
  NULL, NULL,
  'ไม่ได้ให้บริการเนื่องจากออก อปท.', 0, NULL,
  NULL, NULL, NULL,
  NULL, NULL, NULL,
  NULL, NULL, NULL, 0
)
ON DUPLICATE KEY UPDATE
  `survey_year` = VALUES(`survey_year`),
  `source_note` = VALUES(`source_note`),
  `facility_name` = VALUES(`facility_name`),
  `district_name` = VALUES(`district_name`),
  `tambon_name` = VALUES(`tambon_name`),
  `fixed_dental_staff` = VALUES(`fixed_dental_staff`),
  `fixed_dental_staff_count` = VALUES(`fixed_dental_staff_count`),
  `fixed_dental_staff_names` = VALUES(`fixed_dental_staff_names`),
  `rotating_dental_staff_schedule` = VALUES(`rotating_dental_staff_schedule`),
  `rotating_dental_staff_names` = VALUES(`rotating_dental_staff_names`),
  `dental_services` = VALUES(`dental_services`),
  `dental_unit_count` = VALUES(`dental_unit_count`),
  `unit_age_text` = VALUES(`unit_age_text`),
  `ready_unit_count` = VALUES(`ready_unit_count`),
  `repair_unit_count` = VALUES(`repair_unit_count`),
  `broken_unit_count` = VALUES(`broken_unit_count`),
  `procurement_note` = VALUES(`procurement_note`),
  `service_days` = VALUES(`service_days`),
  `avg_patients_per_day` = VALUES(`avg_patients_per_day`),
  `avg_patients_per_month` = VALUES(`avg_patients_per_month`),
  `lat` = VALUES(`lat`),
  `lon` = VALUES(`lon`),
  `status` = VALUES(`status`),
  `updated_at` = CURRENT_TIMESTAMP;

UPDATE `dental_units`
SET `status` = 0,
    `updated_at` = CURRENT_TIMESTAMP
WHERE (`source_sheet` = 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569' AND (`seq_no` IS NULL OR `seq_no` NOT IN (1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20)))
  OR (`source_sheet` = 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ควนโดน' AND (`seq_no` IS NULL OR `seq_no` NOT IN (1, 2, 3, 4)))
  OR (`source_sheet` = 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ควนกาหลง' AND (`seq_no` IS NULL OR `seq_no` NOT IN (1, 2, 3, 4, 5, 6, 7)))
  OR (`source_sheet` = 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ละงู' AND (`seq_no` IS NULL OR `seq_no` NOT IN (1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11)))
  OR (`source_sheet` = 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - มะนัง' AND (`seq_no` IS NULL OR `seq_no` NOT IN (1, 2, 3, 4)))
  OR (`source_sheet` = 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ท่าแพ' AND (`seq_no` IS NULL OR `seq_no` NOT IN (1, 2, 3, 4, 5)))
  OR (`source_sheet` = 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569 - ทุ่งหว้า' AND (`seq_no` IS NULL OR `seq_no` NOT IN (1, 2, 3, 4, 5, 6, 7)));

COMMIT;
