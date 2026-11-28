import test from 'node:test';
import assert from 'node:assert/strict';
import * as facilities from '../app/lib/staff-facilities.js';

test('facility id distinguishes clearing from malformed values', () => {
  assert.equal(facilities.parseFacilityId('12'), 12);
  assert.equal(facilities.parseFacilityId(''), null);
  for (const id of ['12abc', 0, true, 2147483648]) assert.equal(facilities.parseFacilityId(id), undefined);
});

test('approval preselects only a unique exact trimmed match', () => {
  const rows = [{id: 1, name: ' Unit '}, {id: 2, name: 'หน่วย ก'}, {id: 3, name: 'หน่วย ก '}];
  assert.equal(facilities.matchFacilityId(' Unit', rows), 1);
  assert.equal(facilities.matchFacilityId('unit', rows), null);
  assert.equal(facilities.matchFacilityId('หน่วย ก', rows), null);
});
