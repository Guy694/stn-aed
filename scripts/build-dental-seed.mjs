import fs from 'node:fs/promises';
import path from 'node:path';

const PUBLISHED_BASE = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRv-LM9KvtEDdJ0Wm76G9aoFjC8sWU3M7Xi5mjQ_1nVMxBJlSvbf0H3zwxmRS8Ydj_mop1SCrvRR-zP';
const DEFAULT_SOURCE = `${PUBLISHED_BASE}/pubhtml`;
const DEFAULT_OUTPUT = 'database/dental_units.sql';
const SOURCE_SHEET = 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569';
const SURVEY_YEAR = 2569;
const KNOWN_SHEETS = [
  { name: 'สตูล', gid: '0' },
  { name: 'ควนโดน', gid: '1175623185' },
  { name: 'ควนกาหลง', gid: '1741101495' },
  { name: 'ละงู', gid: '1161215562' },
  { name: 'มะนัง', gid: '1750298144' },
  { name: 'ท่าแพ', gid: '211337449' },
  { name: 'ทุ่งหว้า', gid: '1094677762' },
];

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

function cleanText(value) {
  return String(value ?? '')
    .replace(/\r?\n/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/ทุุก/g, 'ทุก')
    .replace(/ขููด/g, 'ขูด')
    .trim();
}

function nullIfEmpty(value) {
  const cleaned = cleanText(value);
  if (!cleaned || cleaned === '-') return null;
  return cleaned;
}

function normalizeSchedule(value) {
  const cleaned = nullIfEmpty(value);
  if (!cleaned) return null;
  if (cleaned === 'ไม่มี') return 'ไม่มี';

  return cleaned
    .replace(/^\((.*)\)$/u, '$1')
    .replace(/(\d+)\s*วัน\/เดือน/u, '$1 วัน/เดือน')
    .replace(/ปีละ\s*(\d+)\s*ครั้ง/u, 'ปีละ $1 ครั้ง')
    .replace(/ครั้งละ\s*(\d+)\s*วัน/u, 'ครั้งละ $1 วัน')
    .trim();
}

function normalizeFacilityName(value) {
  return nullIfEmpty(value);
}

function normalizeDentalServices(value) {
  const cleaned = nullIfEmpty(value);
  if (!cleaned) return null;
  const withoutParens = cleaned.replace(/^\((.*)\)$/u, '$1');
  if (cleaned.includes('ส่งต่อ')) {
    return cleaned.replace(/\s*\/\s*/g, ' / ');
  }
  return withoutParens.replace(/\s*\/\s*/g, '/');
}

function toNumber(value) {
  const cleaned = cleanText(value).replace(/,/g, '');
  if (!cleaned || cleaned === '-') return null;
  const parsed = Number(cleaned);
  if (Number.isFinite(parsed)) return parsed;

  const rangeMatch = cleaned.match(/(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)/u);
  if (rangeMatch) {
    return Math.round((Number(rangeMatch[1]) + Number(rangeMatch[2])) / 2);
  }

  const firstNumberMatch = cleaned.match(/\d+(?:\.\d+)?/u);
  if (firstNumberMatch) return Number(firstNumberMatch[0]);

  return null;
}

function sqlString(value) {
  if (value == null) return 'NULL';
  return `'${String(value).replace(/\\/g, '\\\\').replace(/'/g, "''")}'`;
}

function sqlNumber(value) {
  return value == null ? 'NULL' : String(value);
}

function parseSourceNote(rows) {
  const noteRow = rows.find((row) => {
    const text = cleanText(row.join(' '));
    return text.includes('หมายเหตุ') || text.includes('ข้อมูล ณ วันที่') || text.includes('ข้อมูลวันที่');
  });
  if (!noteRow) return 'ข้อมูล ณ วันที่ 29 เมษายน 2569';
  const text = cleanText(noteRow.join(' '));
  return text
    .replace(/^หมายเหตุ\s*:\s*/u, '')
    .replace(/\s+/g, ' ')
    .trim() || 'ข้อมูล ณ วันที่ 29 เมษายน 2569';
}

function parseDistrictName(rows, sheetName) {
  const text = cleanText(rows[1]?.join(' ') || '');
  if (text.includes('เมืองสตูล')) return 'เมืองสตูล';
  if (text.includes('ควนโดน')) return 'ควนโดน';
  if (text.includes('ควนกาหลง')) return 'ควนกาหลง';
  if (text.includes('ละงู')) return 'ละงู';
  if (text.includes('มะนัง')) return 'มะนัง';
  if (text.includes('ท่าแพ')) return 'ท่าแพ';
  if (text.includes('ทุ่งหว้า')) return 'ทุ่งหว้า';
  return sheetName === 'สตูล' ? 'เมืองสตูล' : sheetName;
}

function sourceSheetForDistrict(districtName) {
  return districtName === 'เมืองสตูล' ? SOURCE_SHEET : `${SOURCE_SHEET} - ${districtName}`;
}

function isFullLayout(rows) {
  const headerText = cleanText(rows.slice(0, 4).map((row) => row.join(' ')).join(' '));
  return headerText.includes('จำนวนยูนิตทันตกรรม') || headerText.includes('อายุการใช้งานยูนิตทันตกรรม');
}

function buildRecord(row, sourceNote, districtName, fullLayout) {
  const seqNo = toNumber(row[0]);
  const facilityName = normalizeFacilityName(row[1]);
  const fixedStaffText = cleanText(row[2]);
  const fixedDentalStaff = fixedStaffText && fixedStaffText !== 'ไม่มี' && fixedStaffText !== '-' ? 1 : 0;
  const fixedDentalStaffCount = toNumber(row[3]) ?? 0;
  const fixedDentalStaffNames = nullIfEmpty(row[4]);
  const rotatingDentalStaffSchedule = normalizeSchedule(row[5]);
  const rotatingDentalStaffNames = fullLayout ? nullIfEmpty(row[6]) : null;
  const dentalServices = normalizeDentalServices(fullLayout ? row[7] : row[6]);
  const dentalUnitCount = toNumber(fullLayout ? row[8] : row[7]) ?? 0;
  const unitAgeText = fullLayout ? nullIfEmpty(row[9]) : null;
  const readyUnitCount = fullLayout ? toNumber(row[10]) : null;
  const repairUnitCount = fullLayout ? toNumber(row[11]) : null;
  const brokenUnitCount = fullLayout ? toNumber(row[12]) : null;
  const procurementNote = fullLayout ? nullIfEmpty(row[13]) : null;
  const serviceDays = nullIfEmpty(fullLayout ? row[14] : row[8]);
  const avgPatientsPerDay = toNumber(fullLayout ? row[15] : row[9]);
  const avgPatientsPerMonth = toNumber(fullLayout ? row[16] : row[10]);
  const hasDentalService = dentalServices != null
    && dentalServices !== 'ไม่มี'
    && !dentalServices.includes('ไม่มียูนิต')
    && !dentalServices.includes('ไม่ได้ให้บริการ');
  const hasServiceSignal = hasDentalService || serviceDays != null || (readyUnitCount ?? 0) > 0;

  return {
    survey_year: SURVEY_YEAR,
    source_sheet: sourceSheetForDistrict(districtName),
    source_note: sourceNote,
    seq_no: seqNo,
    facility_name: facilityName,
    district_name: districtName,
    tambon_name: null,
    fixed_dental_staff: fixedDentalStaff,
    fixed_dental_staff_count: fixedDentalStaffCount,
    fixed_dental_staff_names: fixedDentalStaffNames,
    rotating_dental_staff_schedule: rotatingDentalStaffSchedule,
    rotating_dental_staff_names: rotatingDentalStaffNames,
    dental_services: dentalServices,
    dental_unit_count: dentalUnitCount,
    unit_age_text: unitAgeText,
    ready_unit_count: readyUnitCount,
    repair_unit_count: repairUnitCount,
    broken_unit_count: brokenUnitCount,
    procurement_note: procurementNote,
    service_days: serviceDays,
    avg_patients_per_day: avgPatientsPerDay,
    avg_patients_per_month: avgPatientsPerMonth,
    lat: null,
    lon: null,
    status: dentalUnitCount > 0 && hasServiceSignal ? 1 : 0,
  };
}

function parseRecords(rows, sheetName) {
  const sourceNote = parseSourceNote(rows);
  const districtName = parseDistrictName(rows, sheetName);
  const fullLayout = isFullLayout(rows);

  return rows
    .filter((row) => /^\d+$/u.test(cleanText(row[0])))
    .map((row) => buildRecord(row, sourceNote, districtName, fullLayout));
}

function buildInsertRows(records) {
  return records.map((row) => `(
  ${sqlNumber(row.survey_year)}, ${sqlString(row.source_sheet)}, ${sqlString(row.source_note)}, ${sqlNumber(row.seq_no)},
  ${sqlString(row.facility_name)}, ${sqlString(row.district_name)}, ${sqlString(row.tambon_name)},
  ${sqlNumber(row.fixed_dental_staff)}, ${sqlNumber(row.fixed_dental_staff_count)}, ${sqlString(row.fixed_dental_staff_names)},
  ${sqlString(row.rotating_dental_staff_schedule)}, ${sqlString(row.rotating_dental_staff_names)},
  ${sqlString(row.dental_services)}, ${sqlNumber(row.dental_unit_count)}, ${sqlString(row.unit_age_text)},
  ${sqlNumber(row.ready_unit_count)}, ${sqlNumber(row.repair_unit_count)}, ${sqlNumber(row.broken_unit_count)},
  ${sqlString(row.procurement_note)}, ${sqlString(row.service_days)}, ${sqlNumber(row.avg_patients_per_day)},
  ${sqlNumber(row.avg_patients_per_month)}, ${sqlNumber(row.lat)}, ${sqlNumber(row.lon)}, ${sqlNumber(row.status)}
)`).join(',\n');
}

function buildSql(records) {
  const sourceUrl = PUBLISHED_BASE;
  const sources = [...new Map(records.map((row) => [row.source_sheet, row])).values()];
  const staleConditions = sources.map((sourceRow) => {
    const seqList = records
      .filter((row) => row.source_sheet === sourceRow.source_sheet)
      .map((row) => row.seq_no)
      .join(', ');

    return `(\`source_sheet\` = ${sqlString(sourceRow.source_sheet)} AND (\`seq_no\` IS NULL OR \`seq_no\` NOT IN (${seqList})))`;
  }).join('\n  OR ');

  return `-- Dental unit inventory schema and seed data.
-- Source: ${SOURCE_SHEET}
-- Source URL: ${sourceUrl}
-- Sheets: ${sources.map((row) => row.district_name).join(', ')}
-- Import behavior: create tables when missing, then upsert rows by source_sheet + seq_no.

SET NAMES utf8mb4;
SET time_zone = '+07:00';
START TRANSACTION;

CREATE TABLE IF NOT EXISTS \`dental_units\` (
  \`id\` bigint unsigned NOT NULL AUTO_INCREMENT,
  \`survey_year\` smallint unsigned NOT NULL DEFAULT 2569,
  \`source_sheet\` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'แบบฟอร์มสำรวจครุภัณฑ์ยูนิตทันตกรรม ปี 2569',
  \`source_note\` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT 'ข้อมูล ณ วันที่ 29 เมษายน 2569',
  \`seq_no\` int unsigned DEFAULT NULL,
  \`facility_name\` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'รพ.สต./หน่วยบริการ',
  \`district_name\` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT 'เมืองสตูล',
  \`tambon_name\` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  \`fixed_dental_staff\` tinyint(1) NOT NULL DEFAULT 0 COMMENT 'มีทันตบุคลากรประจำ',
  \`fixed_dental_staff_count\` int unsigned NOT NULL DEFAULT 0,
  \`fixed_dental_staff_names\` text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  \`rotating_dental_staff_schedule\` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  \`rotating_dental_staff_names\` text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  \`dental_services\` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'บริการทันตกรรม เช่น อุด/ขูด/ถอน',
  \`dental_unit_count\` int unsigned NOT NULL DEFAULT 0,
  \`unit_age_text\` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  \`ready_unit_count\` int unsigned DEFAULT NULL,
  \`repair_unit_count\` int unsigned DEFAULT NULL,
  \`broken_unit_count\` int unsigned DEFAULT NULL,
  \`procurement_note\` text COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'จำนวน/รายละเอียดที่ต้องการจัดซื้อ รื้อถอน หรืออื่นๆ',
  \`service_days\` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  \`avg_patients_per_day\` int unsigned DEFAULT NULL,
  \`avg_patients_per_month\` int unsigned DEFAULT NULL,
  \`lat\` decimal(10,7) DEFAULT NULL,
  \`lon\` decimal(10,7) DEFAULT NULL,
  \`status\` tinyint(1) NOT NULL DEFAULT 1 COMMENT '1=เปิดให้บริการ/ใช้งาน, 0=ไม่เปิดให้บริการ',
  \`created_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  \`updated_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`uq_dental_units_source_seq\` (\`source_sheet\`, \`seq_no\`),
  KEY \`idx_dental_units_district\` (\`district_name\`),
  KEY \`idx_dental_units_tambon\` (\`tambon_name\`),
  KEY \`idx_dental_units_location\` (\`lat\`, \`lon\`),
  KEY \`idx_dental_units_status\` (\`status\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='ข้อมูลสำรวจครุภัณฑ์ยูนิตทันตกรรม';

CREATE TABLE IF NOT EXISTS \`dental_unit_reports\` (
  \`id\` bigint unsigned NOT NULL AUTO_INCREMENT,
  \`dental_unit_id\` bigint unsigned NOT NULL,
  \`reporter_name\` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  \`reporter_phone\` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  \`report_type\` enum('damaged','maintenance','battery','missing','other') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'other',
  \`description\` text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  \`status\` enum('pending','in_progress','resolved') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  \`admin_note\` text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  \`notified_at\` timestamp NULL DEFAULT NULL,
  \`resolved_at\` timestamp NULL DEFAULT NULL,
  \`created_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  \`updated_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  KEY \`idx_dental_unit_reports_unit\` (\`dental_unit_id\`),
  KEY \`idx_dental_unit_reports_status\` (\`status\`),
  CONSTRAINT \`fk_dental_unit_reports_unit\`
    FOREIGN KEY (\`dental_unit_id\`) REFERENCES \`dental_units\` (\`id\`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='รายงานปัญหา/แจ้งซ่อมยูนิตทันตกรรม';

INSERT INTO \`dental_units\` (
  \`survey_year\`, \`source_sheet\`, \`source_note\`, \`seq_no\`,
  \`facility_name\`, \`district_name\`, \`tambon_name\`,
  \`fixed_dental_staff\`, \`fixed_dental_staff_count\`, \`fixed_dental_staff_names\`,
  \`rotating_dental_staff_schedule\`, \`rotating_dental_staff_names\`,
  \`dental_services\`, \`dental_unit_count\`, \`unit_age_text\`,
  \`ready_unit_count\`, \`repair_unit_count\`, \`broken_unit_count\`,
  \`procurement_note\`, \`service_days\`, \`avg_patients_per_day\`,
  \`avg_patients_per_month\`, \`lat\`, \`lon\`, \`status\`
) VALUES
${buildInsertRows(records)}
ON DUPLICATE KEY UPDATE
  \`survey_year\` = VALUES(\`survey_year\`),
  \`source_note\` = VALUES(\`source_note\`),
  \`facility_name\` = VALUES(\`facility_name\`),
  \`district_name\` = VALUES(\`district_name\`),
  \`tambon_name\` = VALUES(\`tambon_name\`),
  \`fixed_dental_staff\` = VALUES(\`fixed_dental_staff\`),
  \`fixed_dental_staff_count\` = VALUES(\`fixed_dental_staff_count\`),
  \`fixed_dental_staff_names\` = VALUES(\`fixed_dental_staff_names\`),
  \`rotating_dental_staff_schedule\` = VALUES(\`rotating_dental_staff_schedule\`),
  \`rotating_dental_staff_names\` = VALUES(\`rotating_dental_staff_names\`),
  \`dental_services\` = VALUES(\`dental_services\`),
  \`dental_unit_count\` = VALUES(\`dental_unit_count\`),
  \`unit_age_text\` = VALUES(\`unit_age_text\`),
  \`ready_unit_count\` = VALUES(\`ready_unit_count\`),
  \`repair_unit_count\` = VALUES(\`repair_unit_count\`),
  \`broken_unit_count\` = VALUES(\`broken_unit_count\`),
  \`procurement_note\` = VALUES(\`procurement_note\`),
  \`service_days\` = VALUES(\`service_days\`),
  \`avg_patients_per_day\` = VALUES(\`avg_patients_per_day\`),
  \`avg_patients_per_month\` = VALUES(\`avg_patients_per_month\`),
  \`lat\` = VALUES(\`lat\`),
  \`lon\` = VALUES(\`lon\`),
  \`status\` = VALUES(\`status\`),
  \`updated_at\` = CURRENT_TIMESTAMP;

UPDATE \`dental_units\`
SET \`status\` = 0,
    \`updated_at\` = CURRENT_TIMESTAMP
WHERE ${staleConditions};

COMMIT;
`;
}

async function discoverPublishedSheets(source) {
  const response = await fetch(source);
  if (!response.ok) {
    throw new Error(`Failed to fetch published sheet HTML: ${response.status} ${response.statusText}`);
  }

  const html = await response.text();
  const sheets = [];
  const matcher = /items\.push\(\{name: "([^"]+)", pageUrl: "[^"]+gid=([0-9-]+)"/gu;
  let match = matcher.exec(html);
  while (match) {
    sheets.push({ name: match[1], gid: match[2] });
    match = matcher.exec(html);
  }

  return sheets.length > 0 ? sheets : KNOWN_SHEETS;
}

async function readSource(source, sheet) {
  if (/^https?:\/\//u.test(source)) {
    const response = await fetch(`${PUBLISHED_BASE}/pub?single=true&output=csv&gid=${sheet.gid}`);
    if (!response.ok) {
      throw new Error(`Failed to fetch source CSV for ${sheet.name}: ${response.status} ${response.statusText}`);
    }
    return response.text();
  }

  const stat = await fs.stat(source);
  if (stat.isDirectory()) {
    return fs.readFile(path.join(source, `${sheet.gid}.csv`), 'utf8');
  }

  return fs.readFile(source, 'utf8');
}

async function loadAllRecords(source) {
  if (/^https?:\/\//u.test(source)) {
    const sheets = await discoverPublishedSheets(source);
    const recordsBySheet = await Promise.all(sheets.map(async (sheet) => (
      parseRecords(parseCsv(await readSource(source, sheet)), sheet.name)
    )));
    return recordsBySheet.flat();
  }

  const stat = await fs.stat(source);
  if (stat.isDirectory()) {
    const recordsBySheet = await Promise.all(KNOWN_SHEETS.map(async (sheet) => (
      parseRecords(parseCsv(await readSource(source, sheet)), sheet.name)
    )));
    return recordsBySheet.flat();
  }

  return parseRecords(parseCsv(await readSource(source, KNOWN_SHEETS[0])), KNOWN_SHEETS[0].name);
}

async function main() {
  const source = process.argv[2] || DEFAULT_SOURCE;
  const outputPath = process.argv[3] || DEFAULT_OUTPUT;
  const records = await loadAllRecords(source);

  if (records.length === 0) {
    throw new Error('No dental unit records found in source CSV');
  }

  await fs.writeFile(outputPath, buildSql(records), 'utf8');
  console.log(`Wrote ${records.length} dental unit records to ${outputPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
