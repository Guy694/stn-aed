import { test } from 'node:test';
import assert from 'node:assert/strict';

import { buildStaffNav, findActiveNavItem } from '../app/lib/staff-nav.js';

const none = {
  map: false, dashboard: false, my_reports: false,
  manage_aed: false, manage_dental: false, manage_health_stations: false,
};

const keys = (groups) => groups.flatMap((g) => g.items.map((i) => i.key));

test('admin sees every item including the admin group', () => {
  const nav = buildStaffNav({ role: 'admin', permissions: none });
  assert.deepEqual(nav.map((g) => g.key), ['overview', 'data', 'admin']);
  assert.ok(keys(nav).includes('users'));
  assert.ok(keys(nav).includes('facilities'));
  assert.ok(keys(nav).includes('manage_aed'));
});

test('staff only sees permitted modules, never the admin group, and empty groups are dropped', () => {
  const nav = buildStaffNav({ role: 'user', permissions: { ...none, manage_dental: true } });
  assert.deepEqual(keys(nav), ['home', 'manage_dental']);
  assert.ok(!nav.some((g) => g.key === 'admin'));
});

test('staff with no permissions still gets the home item', () => {
  assert.deepEqual(keys(buildStaffNav({ role: 'user', permissions: none })), ['home']);
});

test('findActiveNavItem picks the longest matching prefix', () => {
  const nav = buildStaffNav({ role: 'admin', permissions: none });
  assert.equal(findActiveNavItem(nav, '/admin/aed')?.key, 'manage_aed');
  assert.equal(findActiveNavItem(nav, '/admin/users/12')?.key, 'users');
  assert.equal(findActiveNavItem(nav, '/staff')?.key, 'home');
  assert.equal(findActiveNavItem(nav, '/dashboard')?.key, 'dashboard');
  assert.equal(findActiveNavItem(nav, '/nowhere'), null);
});

test('findActiveNavItem maps a module dashboard to its module', () => {
  const nav = buildStaffNav({ role: 'admin', permissions: none });
  assert.equal(findActiveNavItem(nav, '/dashboard', 'module=dental')?.key, 'manage_dental');
  assert.equal(findActiveNavItem(nav, '/dashboard', '')?.key, 'dashboard');
});
