import test from 'node:test';
import assert from 'node:assert/strict';
import { buildStaffNav } from '../app/lib/staff-nav.js';

const load = () => import('../app/lib/help/staff-tour.js');
const keys = ['map', 'dashboard', 'my_reports', 'manage_aed', 'manage_dental', 'manage_health_stations'];
const none = Object.fromEntries(keys.map((key) => [key, false]));
const ids = (steps) => steps.map(({ id }) => id);

test('staff without modules are told how to request access', async () => {
  const { buildStaffTour } = await load();
  assert.deepEqual(ids(buildStaffTour({ role: 'user', permissions: none })), ['welcome', 'home-tasks', 'nav', 'no-access', 'account', 'finish']);
});

test('report-only staff see reporting instructions but no management steps', async () => {
  const { buildStaffTour } = await load();
  const steps = ids(buildStaffTour({ role: 'user', permissions: { ...none, my_reports: true } }));
  for (const step of ['reports-search', 'reports-report', 'reports-status']) assert.ok(steps.includes(step), step);
  assert.ok(!steps.some((step) => /^(aed|dental|hs|dash)-/.test(step)));
});

test('AED managers are taken to the exact incident tab', async () => {
  const { buildStaffTour } = await load();
  const steps = buildStaffTour({ role: 'user', permissions: { manage_aed: true } });
  for (const step of ['aed-list', 'aed-edit', 'aed-reports']) assert.ok(ids(steps).includes(step), step);
  assert.equal(steps.find(({ id }) => id === 'aed-reports').href, '/admin/aed?tab=reports');
});

test('admin gets all module instructions and the admin-menu step before finishing', async () => {
  const { buildStaffTour } = await load();
  const steps = ids(buildStaffTour({ role: 'admin', permissions: none }));
  for (const step of ['map', 'dash-filters', 'dash-kpis', 'reports-search', 'reports-report', 'reports-status', 'aed-list', 'aed-edit', 'aed-reports', 'dental-list', 'dental-edit', 'hs-list', 'hs-edit', 'admin-menu']) assert.ok(steps.includes(step), step);
  assert.equal(steps.at(-1), 'finish');
});

test('every destination is permitted for all 64 staff permission combinations', async () => {
  const { buildStaffTour } = await load();
  for (let bits = 0; bits < 64; bits++) {
    const permissions = Object.fromEntries(keys.map((key, i) => [key, Boolean(bits & (1 << i))]));
    const input = { role: 'user', permissions };
    const allowed = new Set(buildStaffNav(input).flatMap(({ items }) => items.map(({ href }) => href)));
    const steps = buildStaffTour(input);
    for (const { href } of steps) assert.ok(allowed.has(href.split('?')[0]), `${bits}: ${href}`);
    const map = steps.find(({ id }) => id === 'map');
    assert.equal(Boolean(map), permissions.map);
    if (map) {
      assert.equal(map.href, '/staff');
      assert.equal([map.target].flat()[0], 'nav-map');
    }
  }
});

test('step matching ignores trailing slashes but requires requested query values', async () => {
  const { matchesStepHref } = await load();
  assert.ok(matchesStepHref('/admin/aed?tab=reports', '/admin/aed/', new URLSearchParams('tab=reports&district=all')));
  assert.ok(!matchesStepHref('/admin/aed?tab=reports', '/admin/aed/', new URLSearchParams('tab=aed')));
  assert.ok(!matchesStepHref('/admin/aed?tab=reports', '/admin/aed/', new URLSearchParams()));
  assert.ok(!matchesStepHref('/admin/aed?tab=reports', '/admin/aed/extra/', new URLSearchParams('tab=reports')));
  assert.ok(matchesStepHref('/staff', '/staff/', new URLSearchParams()));
});

test('completion and resume keys are versioned and separate for each account', async () => {
  const { tourStorageKeys } = await load();
  assert.deepEqual(tourStorageKeys(7), { done: 'stnaed.tour.v1:7', run: 'stnaed.tour.v1:7:run' });
  assert.notEqual(tourStorageKeys(7).run, tourStorageKeys(8).run);
});
