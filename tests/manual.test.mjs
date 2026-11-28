import test from 'node:test';
import assert from 'node:assert/strict';
import { buildStaffNav } from '../app/lib/staff-nav.js';

const load = () => import('../app/lib/help/manual.js');

test('manual topics have unique anchors, known groups and real destinations', async () => {
  const { MANUAL, MANUAL_GROUPS } = await load();
  const groups = new Set(MANUAL_GROUPS.map(({ id }) => id));
  const links = new Set(['/staff', '/staff/help', '/map', '/login', '/register', ...buildStaffNav({ role: 'admin' }).flatMap(({ items }) => items.map(({ href }) => href))]);
  assert.equal(new Set(MANUAL.map(({ id }) => id)).size, MANUAL.length);
  for (const { id, group, steps, link } of MANUAL) {
    assert.ok(groups.has(group), id);
    assert.ok(steps.length, id);
    assert.ok(links.has(link.href.split('?')[0]), `${id}: ${link.href}`);
  }
});

test('staff without permissions see the public account and startup topics only', async () => {
  const { manualFor } = await load();
  const topics = manualFor({ role: 'user', permissions: {} });
  assert.ok(topics.some(({ group }) => group === 'start'));
  assert.ok(topics.some(({ group }) => group === 'account'));
  assert.ok(topics.every(({ permission, adminOnly }) => !permission && !adminOnly));
});

test('reporting access unlocks reporting instructions but not data management', async () => {
  const { manualFor } = await load();
  const topics = manualFor({ role: 'user', permissions: { my_reports: true } });
  assert.ok(topics.some(({ id }) => id === 'report-aed'));
  assert.ok(topics.some(({ id }) => id === 'report-history'));
  assert.ok(topics.every(({ group }) => !['data', 'admin', 'map-dashboard'].includes(group)));
});

test('admin sees all topics even with no module flags set', async () => {
  const { MANUAL, manualFor } = await load();
  assert.ok(manualFor({ role: 'admin' }).some(({ adminOnly }) => adminOnly));
  assert.deepEqual(manualFor({ role: 'admin', permissions: {} }), MANUAL);
});

test('nonempty groups retain the canonical order, not input order', async () => {
  const { groupTopics } = await load();
  const reports = { id: 'r', group: 'reports' };
  const start = { id: 's', group: 'start' };
  const groups = groupTopics([reports, start]);
  assert.deepEqual(groups.map(({ id, topics }) => [id, topics]), [['start', [start]], ['reports', [reports]]]);
  assert.deepEqual(groupTopics([]), []);
});
