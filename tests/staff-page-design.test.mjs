import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const targets = {
  'dashboard': ['dash-filters', 'dash-kpis'],
  'my-reports': ['reports-search', 'reports-report-btn', 'reports-tabs', 'reports-list'],
  'admin/aed': ['aed-filters', 'aed-add', 'aed-edit', 'aed-tabs', 'aed-report-status'],
  'admin/dental': ['dental-list', 'dental-add', 'dental-edit'],
  'admin/health-stations': ['hs-list', 'hs-add', 'hs-edit'],
};
for (const [page, keys] of Object.entries(targets)) {
  test(`${page} mounts the guide’s named targets`, () => {
    for (const key of keys) assert.ok(source(`app/${page}/page.js`).includes(`data-tour="${key}"`), key);
  });
}
test('staff data tables use the labelled scroll region', () => {
  for (const page of ['dashboard', 'admin/aed', 'admin/dental', 'admin/health-stations', 'admin/users', 'admin/audit', 'admin/facilities']) {
    const code = source(`app/${page}/page.js`);
    assert.ok((code.match(/<TableRegion\b/g) || []).length >= (code.match(/<table\b/g) || []).length, page);
  }
});
