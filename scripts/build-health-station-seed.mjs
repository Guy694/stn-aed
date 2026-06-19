import fs from 'node:fs/promises';
import mysql from 'mysql2/promise';
import 'dotenv/config';

const SOURCE_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vR7mKmujq3ExCd_1gPpcVGoMfKEzxNhR6EaKTgFkMAAs5iVXY0yR0Oxz4eXGVpzjA/pub?gid=542749231&single=true&output=csv';

const STATUS_COLUMNS = [
  ['bp_monitor_status', 'has_bp_monitor', 'เครื่องวัดความดันดิจิทัล'],
  ['dtx_status', 'has_dtx', 'เครื่องตรวจน้ำตาลปลายนิ้ว'],
  ['scale_status', 'has_scale', 'เครื่องชั่งน้ำหนัก'],
  ['height_meter_status', 'has_height_meter', 'เครื่องวัดส่วนสูง'],
  ['waist_tape_status', 'has_waist_tape', 'สายวัดรอบเอว'],
  ['pulse_oximeter_status', 'has_pulse_oximeter', 'เครื่องวัดออกซิเจนปลายนิ้ว'],
  ['telemedicine_device_status', 'has_telemedicine_device', 'Tablet หรือ Notebook สำหรับบันทึกข้อมูล/Telemedicine'],
  ['id_card_reader_status', 'has_id_card_reader', 'เครื่องอ่านบัตรประชาชน'],
  ['internet_status', 'has_internet', 'Internet SIM หรือ Wi-Fi'],
];

const DISTRICT_BY_CODE = new Map([
  ...range('09604', '09620', 'เมืองสตูล'),
  ...range('09621', '09624', 'ควนโดน'),
  ...range('09625', '09629', 'ควนกาหลง'),
  ...range('09630', '09633', 'ท่าแพ'),
  ...range('09634', '09642', 'ละงู'),
  ...range('09643', '09648', 'ทุ่งหว้า'),
  ...range('09649', '09651', 'มะนัง'),
  ['14096', 'ควนกาหลง'],
  ['14097', 'ควนกาหลง'],
  ['14098', 'ท่าแพ'],
  ['14715', 'ทุ่งหว้า'],
  ['22015', 'ละงู'],
  ['24058', 'ท่าแพ'],
  ['24672', 'เมืองสตูล'],
  ['77654', 'เมืองสตูล'],
  ['77707', 'ละงู'],
  ['77708', 'เมืองสตูล'],
]);

const TAMBON_BY_CODE = new Map([
  ['09604', 'คลองขุด'],
  ['09605', 'ควนขัน'],
  ['09606', 'บ้านควน'],
  ['09608', 'ฉลุง'],
  ['09609', 'ฉลุง'],
  ['09610', 'เกาะสาหร่าย'],
  ['09611', 'เกาะสาหร่าย'],
  ['09612', 'เกาะสาหร่าย'],
  ['09613', 'ตันหยงโป'],
  ['09614', 'เจ๊ะบิลัง'],
  ['09616', 'ตำมะลัง'],
  ['09618', 'ปูยู'],
  ['09621', 'ควนโดน'],
  ['09622', 'ควนโดน'],
  ['09623', 'ย่านซื่อ'],
  ['09625', 'ควนกาหลง'],
  ['09627', 'ทุ่งนุ้ย'],
  ['09630', 'แป-ระ'],
  ['09631', 'สาคร'],
  ['09634', 'ละงู'],
  ['09637', 'เขาขาว'],
  ['09639', 'ปากน้ำ'],
  ['09641', 'น้ำผุด'],
  ['09642', 'แหลมสน'],
  ['09645', 'ขอนคลาน'],
  ['09646', 'ทุ่งบุหลัง'],
  ['09649', 'ปาล์มพัฒนา'],
  ['09652', null],
  ['14096', null],
  ['14097', 'ควนกาหลง'],
  ['14098', 'ท่าเรือ'],
  ['14715', 'ทุ่งหว้า'],
  ['22015', 'แหลมสน'],
  ['24058', 'ท่าแพ'],
  ['24672', 'พิมาน'],
  ['77654', 'คลองขุด'],
  ['77707', 'กำแพง'],
  ['77708', 'พิมาน'],
]);

function range(start, end, value) {
  const rows = [];
  for (let code = Number(start); code <= Number(end); code += 1) {
    rows.push([String(code).padStart(start.length, '0'), value]);
  }
  return rows;
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (inQuotes) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field.replace(/\r$/, ''));
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.replace(/\r$/, ''));
    rows.push(row);
  }

  return rows;
}

async function readCsvText() {
  const inputIndex = process.argv.indexOf('--input');
  if (inputIndex >= 0 && process.argv[inputIndex + 1]) {
    return fs.readFile(process.argv[inputIndex + 1], 'utf8');
  }

  const response = await fetch(SOURCE_URL);
  if (!response.ok) {
    throw new Error(`Failed to fetch source CSV: ${response.status}`);
  }
  return response.text();
}

async function loadHealthFacilities() {
  const hasDbEnv = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'].every((key) => process.env[key]);
  if (!hasDbEnv) return [];

  const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: parseInt(process.env.DB_PORT || '3306', 10),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: 'utf8mb4',
  });

  try {
    const [facilities] = await pool.query(
      `SELECT id, name, typecode, district_name, tambon,
              CAST(lat AS DOUBLE) AS lat, CAST(lon AS DOUBLE) AS lon
       FROM health_facilities
       WHERE lat IS NOT NULL AND lon IS NOT NULL
       ORDER BY id`,
    );
    return facilities;
  } finally {
    await pool.end();
  }
}

function normalizeName(value = '') {
  return value
    .replace(/\s+/g, '')
    .replace(/[().,ฯ]/g, '')
    .replace(/-/g, '')
    .replace(/หมู่ที่\s*\d+/g, '')
    .replace(/^\d+\s*-\s*/g, '')
    .replace(/โรงพยาบาลส่งเสริมสุขภาพตำบล/g, 'รพ.สต.')
    .replace(/ศูนย์สุขภาพชุมชนตำบล/g, 'ศูนย์สุขภาพชุมชน')
    .replace(/ตำบล/g, '')
    .replace(/อำเภอ/g, '')
    .replace(/จังหวัด/g, '')
    .replace(/สังกัดอบจ/g, '')
    .replace(/อุได/g, 'อุใด')
    .replace(/กระทูน/g, 'กะทูน')
    .replace(/เฉลิมพระเกียรติ60พรรษานวมินทราชินี/g, 'เฉลิมพระเกียรติ')
    .replace(/เฉลิมพระเกียรติ๖๐พรรษานวมินทราชินี/g, 'เฉลิมพระเกียรติ')
    .trim();
}

function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a) return b.length;
  if (!b) return a.length;

  const previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  const current = Array.from({ length: b.length + 1 }, () => 0);

  for (let i = 1; i <= a.length; i += 1) {
    current[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(
        current[j - 1] + 1,
        previous[j] + 1,
        previous[j - 1] + cost,
      );
    }
    previous.splice(0, previous.length, ...current);
  }

  return previous[b.length];
}

function similarityScore(a, b) {
  const maxLength = Math.max(a.length, b.length);
  if (!maxLength) return 0;
  return Math.round((1 - levenshtein(a, b) / maxLength) * 100);
}

function pickFacilityMatch(facilities, record) {
  const target = normalizeName(record.station_name);
  if (!target) return null;

  let best = null;
  for (const facility of facilities) {
    const normalizedFacility = normalizeName(facility.name);
    if (!normalizedFacility) continue;

    let score = similarityScore(target, normalizedFacility);
    if (target === normalizedFacility) score += 1000;
    if (target.includes(normalizedFacility) || normalizedFacility.includes(target)) score += 250;
    if (record.district_name && facility.district_name === record.district_name) score += 45;
    if (record.tambon_name && facility.tambon === record.tambon_name) score += 25;
    if (record.facility_code && facility.name.includes(record.facility_code)) score += 20;
    if (record.station_name.includes('(สาขา)') === facility.name.includes('(สาขา)')) score += 15;
    if (record.station_type === 'rphst' && facility.typecode?.includes('รพ.สต.')) score += 10;
    score -= Math.abs(target.length - normalizedFacility.length);

    if (!best || score > best.score) best = { facility, score };
  }

  return best && best.score >= 82 ? best : null;
}

function statusValue(value) {
  const trimmed = (value || '').trim();
  if (!trimmed) return 'unknown';
  if (trimmed === 'มีและใช้งานได้') return 'working';
  if (trimmed === 'มีแต่ชำรุด') return 'broken';
  if (trimmed === 'ไม่มี') return 'missing';
  return 'unknown';
}

function inferTambon(code, stationName) {
  const explicit = stationName.match(/ตำบล\s*([^\s]+)/);
  if (explicit) return explicit[1].trim();
  if (TAMBON_BY_CODE.has(code)) return TAMBON_BY_CODE.get(code);
  return null;
}

function stationType(serviceUnitType) {
  return serviceUnitType.includes('รพ.สต.') ? 'rphst' : 'community';
}

function sqlString(value) {
  if (value == null || value === '') return 'NULL';
  return `'${String(value).replace(/\\/g, '\\\\').replace(/'/g, "''")}'`;
}

function sqlNumber(value) {
  return value == null ? 'NULL' : String(value);
}

function toRecord(row, header, facilities) {
  const data = Object.fromEntries(header.map((name, index) => [name, (row[index] || '').trim()]));
  const code = data['รหัสหน่วยบริการ'];
  const equipment = Object.fromEntries(
    STATUS_COLUMNS.flatMap(([statusField, hasField, sourceField]) => {
      const status = statusValue(data[sourceField]);
      return [
        [statusField, status],
        [hasField, status === 'working' ? 1 : 0],
      ];
    }),
  );

  const record = {
    facility_code: code,
    station_name: data['หน่วยบริการ'],
    service_unit_type: data['ประเภทหน่วยบริการ'],
    station_type: stationType(data['ประเภทหน่วยบริการ']),
    is_pilot: data['นำร่อง'] === 'TRUE' ? 1 : 0,
    district_name: DISTRICT_BY_CODE.get(code) ?? null,
    tambon_name: inferTambon(code, data['หน่วยบริการ']),
    target_area: data['หน่วยบริการ'],
    portable_equipment: 0,
    has_educational_materials: 0,
    has_aom_assigned: 0,
    aom_schedule: null,
    is_open: 1,
    open_hours: null,
    lat: null,
    lon: null,
    notes: data['หมายเหตุ'] || null,
    surveyor: data['ผู้สำรวจ'] || null,
    surveyed_at: data['วันที่สำรวจ'] || null,
    ...equipment,
  };
  const match = pickFacilityMatch(facilities, record);
  return {
    ...record,
    lat: match?.facility.lat ?? null,
    lon: match?.facility.lon ?? null,
  };
}

function valuesSql(row) {
  const values = [
    sqlString(row.facility_code),
    sqlString(row.station_name),
    sqlString(row.service_unit_type),
    sqlString(row.district_name),
    sqlString(row.tambon_name),
    sqlString(row.target_area),
    sqlString(row.station_type),
    row.is_pilot,
    row.portable_equipment,
    ...STATUS_COLUMNS.flatMap(([statusField, hasField]) => [sqlString(row[statusField]), row[hasField]]),
    row.has_educational_materials,
    row.has_aom_assigned,
    sqlString(row.aom_schedule),
    row.is_open,
    sqlString(row.open_hours),
    sqlNumber(row.lat),
    sqlNumber(row.lon),
    sqlString(row.surveyor),
    sqlString(row.surveyed_at),
    sqlString(row.notes),
  ];

  return `(${values.join(', ')})`;
}

function buildSql(records) {
  return `-- Health Station schema and seed data.
-- Source: แบบสำรวจอุปกรณ์ Smart Health Station จังหวัดสตูล
-- Generated from: ${SOURCE_URL}
-- Rows: ${records.length}

SET NAMES utf8mb4;
SET time_zone = '+07:00';

DROP TABLE IF EXISTS \`health_stations\`;

CREATE TABLE \`health_stations\` (
  \`id\` bigint unsigned NOT NULL AUTO_INCREMENT,
  \`facility_code\` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'รหัสหน่วยบริการ',
  \`station_name\` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'ชื่อ Health Station / หน่วยบริการ',
  \`service_unit_type\` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'ประเภทหน่วยบริการจากแบบสำรวจ',
  \`district_name\` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'อำเภอ',
  \`tambon_name\` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'ตำบล',
  \`target_area\` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'พื้นที่เป้าหมาย/ชุมชน',
  \`station_type\` enum('community','rphst') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'community'
    COMMENT 'community=จุดบริการชุมชน, rphst=ใน รพ.สต.',
  \`is_pilot\` tinyint(1) NOT NULL DEFAULT 0 COMMENT '1=หน่วยนำร่องจากแบบสำรวจ',
  \`portable_equipment\` tinyint(1) NOT NULL DEFAULT 0 COMMENT '1=อุปกรณ์ขนไป-กลับ (ไม่ได้วางประจำ), 0=วางประจำ',
  \`bp_monitor_status\` enum('unknown','working','broken','missing') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'unknown' COMMENT 'เครื่องวัดความดันดิจิทัล',
  \`has_bp_monitor\` tinyint(1) NOT NULL DEFAULT 0 COMMENT '1=เครื่องวัดความดันดิจิทัลใช้งานได้',
  \`dtx_status\` enum('unknown','working','broken','missing') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'unknown' COMMENT 'เครื่องตรวจน้ำตาลปลายนิ้ว',
  \`has_dtx\` tinyint(1) NOT NULL DEFAULT 0 COMMENT '1=เครื่องตรวจน้ำตาลปลายนิ้วใช้งานได้',
  \`scale_status\` enum('unknown','working','broken','missing') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'unknown' COMMENT 'เครื่องชั่งน้ำหนัก',
  \`has_scale\` tinyint(1) NOT NULL DEFAULT 0 COMMENT '1=เครื่องชั่งน้ำหนักใช้งานได้',
  \`height_meter_status\` enum('unknown','working','broken','missing') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'unknown' COMMENT 'เครื่องวัดส่วนสูง',
  \`has_height_meter\` tinyint(1) NOT NULL DEFAULT 0 COMMENT '1=เครื่องวัดส่วนสูงใช้งานได้',
  \`waist_tape_status\` enum('unknown','working','broken','missing') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'unknown' COMMENT 'สายวัดรอบเอว',
  \`has_waist_tape\` tinyint(1) NOT NULL DEFAULT 0 COMMENT '1=สายวัดรอบเอวใช้งานได้',
  \`pulse_oximeter_status\` enum('unknown','working','broken','missing') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'unknown' COMMENT 'เครื่องวัดออกซิเจนปลายนิ้ว',
  \`has_pulse_oximeter\` tinyint(1) NOT NULL DEFAULT 0 COMMENT '1=เครื่องวัดออกซิเจนปลายนิ้วใช้งานได้',
  \`telemedicine_device_status\` enum('unknown','working','broken','missing') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'unknown' COMMENT 'Tablet/Notebook สำหรับบันทึกข้อมูลหรือ Telemedicine',
  \`has_telemedicine_device\` tinyint(1) NOT NULL DEFAULT 0 COMMENT '1=Tablet/Notebook ใช้งานได้',
  \`id_card_reader_status\` enum('unknown','working','broken','missing') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'unknown' COMMENT 'เครื่องอ่านบัตรประชาชน',
  \`has_id_card_reader\` tinyint(1) NOT NULL DEFAULT 0 COMMENT '1=เครื่องอ่านบัตรประชาชนใช้งานได้',
  \`internet_status\` enum('unknown','working','broken','missing') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'unknown' COMMENT 'Internet SIM หรือ Wi-Fi',
  \`has_internet\` tinyint(1) NOT NULL DEFAULT 0 COMMENT '1=Internet SIM หรือ Wi-Fi ใช้งานได้',
  \`has_educational_materials\` tinyint(1) NOT NULL DEFAULT 0 COMMENT 'มีโปสเตอร์/เอกสารให้ความรู้',
  \`has_aom_assigned\` tinyint(1) NOT NULL DEFAULT 0 COMMENT 'มี อสม.อยู่ประจำ',
  \`aom_schedule\` text COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'ตารางการปฏิบัติงาน อสม. (หมุนเวียน)',
  \`is_open\` tinyint(1) NOT NULL DEFAULT 1 COMMENT 'สถานะการเปิด Health Station',
  \`open_hours\` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'เวลา/วันให้บริการ',
  \`lat\` decimal(10,7) DEFAULT NULL,
  \`lon\` decimal(10,7) DEFAULT NULL,
  \`surveyor\` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'ผู้สำรวจ',
  \`surveyed_at\` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'วันที่สำรวจตามชีต',
  \`notes\` text COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'หมายเหตุ',
  \`created_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  \`updated_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`uk_hs_facility_code\` (\`facility_code\`),
  KEY \`idx_hs_district\` (\`district_name\`),
  KEY \`idx_hs_tambon\` (\`tambon_name\`),
  KEY \`idx_hs_location\` (\`lat\`, \`lon\`),
  KEY \`idx_hs_status\` (\`is_open\`),
  KEY \`idx_hs_type\` (\`station_type\`),
  KEY \`idx_hs_pilot\` (\`is_pilot\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='ข้อมูล Health Station จุดบริการสุขภาพชุมชน';

INSERT INTO \`health_stations\` (
  \`facility_code\`, \`station_name\`, \`service_unit_type\`, \`district_name\`, \`tambon_name\`,
  \`target_area\`, \`station_type\`, \`is_pilot\`, \`portable_equipment\`,
  \`bp_monitor_status\`, \`has_bp_monitor\`,
  \`dtx_status\`, \`has_dtx\`,
  \`scale_status\`, \`has_scale\`,
  \`height_meter_status\`, \`has_height_meter\`,
  \`waist_tape_status\`, \`has_waist_tape\`,
  \`pulse_oximeter_status\`, \`has_pulse_oximeter\`,
  \`telemedicine_device_status\`, \`has_telemedicine_device\`,
  \`id_card_reader_status\`, \`has_id_card_reader\`,
  \`internet_status\`, \`has_internet\`,
  \`has_educational_materials\`, \`has_aom_assigned\`, \`aom_schedule\`,
  \`is_open\`, \`open_hours\`, \`lat\`, \`lon\`, \`surveyor\`, \`surveyed_at\`, \`notes\`
) VALUES
${records.map(valuesSql).join(',\n')};
`;
}

async function main() {
  const rows = parseCsv(await readCsvText());
  const facilities = await loadHealthFacilities();
  const header = rows[2];
  if (!header?.includes('รหัสหน่วยบริการ') || !header?.includes('หน่วยบริการ')) {
    throw new Error('Unexpected Health Station CSV structure');
  }

  const records = rows
    .slice(3)
    .filter((row) => (row[0] || '').trim())
    .map((row) => toRecord(row, header, facilities));

  await fs.writeFile('database/health_stations.sql', buildSql(records));
  const withCoords = records.filter((record) => record.lat != null && record.lon != null).length;
  console.log(`Wrote database/health_stations.sql with ${records.length} rows (${withCoords} with coordinates)`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
