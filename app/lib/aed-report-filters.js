import { parseFacilityId } from './staff-facilities.js';
import { formatThaiDate } from './format.js';

export const REPORT_STATUSES = { pending: 'รอรับเรื่อง', in_progress: 'กำลังดำเนินการ', resolved: 'แก้ไขแล้ว' };
export const REPORT_TYPES = { damaged: 'เครื่องชำรุด/เสียหาย', maintenance: 'ต้องการบำรุงรักษา', missing: 'เครื่องหาย/สูญหาย', battery: 'แบตเตอรี่หมด/ใกล้หมด', other: 'อื่นๆ' };
export const FILTER_LABELS = { status: 'สถานะ', type: 'ประเภทปัญหา', district: 'อำเภอ', facility: 'หน่วยบริการผู้แจ้ง', from: 'ตั้งแต่วันที่', to: 'ถึงวันที่', q: 'ค้นหา' };

function dateOnly(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '1000-01-01' || value >= '9999-12-31') return '';
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value ? value : '';
}

export function parseReportFilters(input) {
  const read = (key, limit = 255) => String((typeof input?.get === 'function' ? input.get(key) : [input?.[key]].flat()[0]) ?? '').trim().slice(0, limit);
  const status = read('status'), type = read('type'), facility = read('facility');
  return {
    status: Object.hasOwn(REPORT_STATUSES, status) ? status : '',
    type: Object.hasOwn(REPORT_TYPES, type) ? type : '',
    district: read('district'), facility: facility === 'none' ? 'none' : parseFacilityId(facility) || '',
    from: dateOnly(read('from')), to: dateOnly(read('to')), q: read('q'),
  };
}

export function buildReportWhere(filters) {
  const clauses = [], params = [];
  function add(sql, ...values) { clauses.push(sql); params.push(...values); }
  if (filters.status) add('r.status = ?', filters.status);
  if (filters.type) add('r.report_type = ?', filters.type);
  if (filters.district) add('a.district_name = ?', filters.district);
  if (filters.facility === 'none') add('r.reporter_facility_id IS NULL');
  else if (filters.facility) add('r.reporter_facility_id = ?', filters.facility);
  if (filters.from) add('r.created_at >= ?', `${filters.from} 00:00:00`);
  if (filters.to) {
    const nextDay = new Date(`${filters.to}T00:00:00Z`);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);
    add('r.created_at < ?', `${nextDay.toISOString().slice(0, 10)} 00:00:00`);
  }
  if (filters.q) {
    const pattern = `%${filters.q.replace(/[!%_]/g, '!$&')}%`;
    add("(a.location_name LIKE ? ESCAPE '!' OR r.description LIKE ? ESCAPE '!')", pattern, pattern);
  }
  return { where: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '', params };
}

export const facilityLabel = (id, name) => name || (id ? `หน่วยที่ลบแล้ว (#${id})` : 'ไม่ระบุ');

export function summarizeReports(rows) {
  const status = new Map(Object.keys(REPORT_STATUSES).map((key) => [key, 0]));
  const type = new Map(), district = new Map(), facility = new Map(), facilityNames = new Map();
  const count = (map, key) => map.set(key, (map.get(key) || 0) + 1);
  for (const r of rows) {
    count(status, r.status);
    count(type, r.report_type);
    count(district, r.district_name || 'ไม่ระบุ');
    const id = r.reporter_facility_id ?? null;
    count(facility, id);
    facilityNames.set(id, facilityLabel(id, r.reporter_facility_name));
  }
  return { status: [...status].map(([key, n]) => [REPORT_STATUSES[key] || '—', n]),
    type: [...type].map(([key, n]) => [REPORT_TYPES[key] || '—', n]), district: [...district],
    facility: [...facility].map(([id, n]) => [facilityNames.get(id), n]) };
}

export function describeReportFilters(filters, options) {
  return Object.entries(FILTER_LABELS).map(([key, label]) => {
    const value = filters[key];
    if (!value) return [label, 'ทั้งหมด'];
    if (key === 'status' || key === 'type') return [label, (key === 'status' ? REPORT_STATUSES : REPORT_TYPES)[value]];
    if (key === 'facility') return [label, value === 'none' ? 'ไม่ระบุ' : facilityLabel(value, options.facilities.find((f) => f.id === value)?.name)];
    if (key === 'from' || key === 'to') return [label, formatThaiDate(`${value}T00:00:00+07:00`, { time: false })];
    return [label, value];
  });
}
