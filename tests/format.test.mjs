import { test } from 'node:test';
import assert from 'node:assert/strict';

import { formatThaiDate, dash, formatNumber } from '../app/lib/format.js';

test('formatThaiDate renders Thai BE short date with time in Asia/Bangkok', () => {
  assert.equal(formatThaiDate('2026-11-27T13:58:00+07:00'), '27 พ.ย. 69 13:58');
});

test('formatThaiDate converts other timezones to Asia/Bangkok', () => {
  assert.equal(formatThaiDate('2026-11-27T06:58:00Z'), '27 พ.ย. 69 13:58');
});

test('formatThaiDate without time', () => {
  assert.equal(formatThaiDate('2026-11-27T13:58:00+07:00', { time: false }), '27 พ.ย. 69');
});

test('formatThaiDate returns dash for null/invalid', () => {
  assert.equal(formatThaiDate(null), '—');
  assert.equal(formatThaiDate(undefined), '—');
  assert.equal(formatThaiDate(''), '—');
  assert.equal(formatThaiDate('nope'), '—');
});

test('dash replaces missing values but keeps 0', () => {
  assert.equal(dash(null), '—');
  assert.equal(dash(undefined), '—');
  assert.equal(dash(''), '—');
  assert.equal(dash(0), 0);
  assert.equal(dash('ก'), 'ก');
});

test('formatNumber uses th-TH grouping and dash for null', () => {
  assert.equal(formatNumber(1234), '1,234');
  assert.equal(formatNumber(0), '0');
  assert.equal(formatNumber(null), '—');
  assert.equal(formatNumber(undefined), '—');
});
