import test from 'node:test';
import assert from 'node:assert/strict';
import * as access from '../app/lib/aed-report-access.js';

test('reporting is broader than export permission', () => {
  assert.deepEqual(access.reportAccess('admin', {}), { canReport: true, canManage: true });
  assert.deepEqual(access.reportAccess('user', { manage_aed: true }), { canReport: true, canManage: true });
  assert.deepEqual(access.reportAccess('user', { my_reports: true }), { canReport: true, canManage: false });
  assert.deepEqual(access.reportAccess('user', {}), { canReport: false, canManage: false });
});

test('report insert uses account identity, not caller identity fields', () => {
  assert.deepEqual(access.reportInsertValues(9, { id: 4, full_name: 'ชื่อจริง', facility_id: 8 }, {
    reporter_name: 'ignored', reporter_user_id: 99, reporter_facility_id: 100, reporter_phone: ' 555 ', report_type: 'other',
  }), [9, 4, 8, 'ชื่อจริง', '555', 'other', null]);
});
