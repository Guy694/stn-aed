import test from 'node:test';
import assert from 'node:assert/strict';
import * as reporting from '../app/lib/aed-report-filters.js';

test('combines parameterized filters and includes the entire Thai end date', () => {
  const { where, params } = reporting.buildReportWhere(reporting.parseReportFilters(new URLSearchParams({
    status: 'pending', type: 'other', district: 'เมือง', facility: '17', from: '2026-11-27', to: '2026-11-30', q: "50%_!",
  })));
  assert.match(where, /r\.created_at >= \? AND r\.created_at < \?/);
  assert.doesNotMatch(where, /เมือง|50%/);
  assert.deepEqual(params, ['pending', 'other', 'เมือง', 17, '2026-11-27 00:00:00', '2026-12-01 00:00:00', '%50!%!_!!%', '%50!%!_!!%']);
});

test('invalid dates do not roll forward and unassigned facility uses NULL', () => {
  const filters = reporting.parseReportFilters({ status: 'bogus', facility: 'none', to: '2026-02-30' });
  assert.deepEqual(reporting.buildReportWhere(filters), { where: 'WHERE r.reporter_facility_id IS NULL', params: [] });
});

test('summary counts filtered rows across all four dimensions', () => {
  const result = reporting.summarizeReports([{ status: 'pending', report_type: 'other', district_name: 'เมือง', reporter_facility_id: null }]);
  assert.deepEqual(result, { status: [['รอรับเรื่อง', 1], ['กำลังดำเนินการ', 0], ['แก้ไขแล้ว', 0]],
    type: [['อื่นๆ', 1]], district: [['เมือง', 1]], facility: [['ไม่ระบุ', 1]] });
});
