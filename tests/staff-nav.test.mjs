import { test } from 'node:test';
import assert from 'node:assert/strict';

import { buildStaffNav, findActiveNavItem } from '../app/lib/staff-nav.js';

const none = {
  map: false, dashboard: false, my_reports: false,
  manage_aed: false, manage_dental: false, manage_health_stations: false,
};

const keys = (groups) => groups.flatMap((g) => g.items.map((i) => i.key));

test('AED directory and AED management have distinct labels and permissions', () => {
  const staff = buildStaffNav({ role: 'user', permissions: { my_reports: true } });
  assert.equal(findActiveNavItem(staff, '/my-reports/')?.label, 'AED');
  assert.equal(findActiveNavItem(staff, '/admin/aed/'), null);
  const manager = buildStaffNav({ role: 'user', permissions: { manage_aed: true } });
  assert.equal(findActiveNavItem(manager, '/admin/aed/')?.label, 'จัดการ AED');
});

test('admin sees every item including the admin group', () => {
  const nav = buildStaffNav({ role: 'admin', permissions: none });
  assert.deepEqual(nav.map((g) => g.key), ['overview', 'data', 'admin', 'help']);
  assert.ok(keys(nav).includes('users'));
  assert.ok(keys(nav).includes('facilities'));
  assert.ok(keys(nav).includes('manage_aed'));
  assert.ok(keys(nav).includes('help'));
});

test('staff only sees permitted modules, never the admin group, and empty groups are dropped', () => {
  const nav = buildStaffNav({ role: 'user', permissions: { ...none, manage_dental: true } });
  assert.deepEqual(keys(nav), ['home', 'manage_dental', 'help']);
  assert.ok(!nav.some((g) => g.key === 'admin'));
});

test('staff with no permissions still gets the home and help items', () => {
  assert.deepEqual(keys(buildStaffNav({ role: 'user', permissions: none })), ['home', 'help']);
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

test('every nav label is Thai (only "AED" allowed in Latin)', () => {
  const nav = buildStaffNav({ role: 'admin', permissions: none });
  for (const item of nav.flatMap((g) => g.items)) {
    assert.match(item.label, /^[\u0E00-\u0E7F0-9\s()AED]+$/, `label of ${item.key}: ${item.label}`);
  }
});

test('help entry is visible to everyone and active on /staff/help/', () => {
  const nav = buildStaffNav({ role: 'user', permissions: none });
  const help = nav.find((g) => g.key === 'help');
  assert.equal(help?.label, 'ช่วยเหลือ');
  assert.deepEqual(help.items, [{ key: 'help', label: 'คู่มือการใช้งาน', href: '/staff/help', icon: 'help' }]);
  assert.equal(findActiveNavItem(nav, '/staff/help/')?.key, 'help');
  assert.equal(findActiveNavItem(nav, '/staff/')?.key, 'home');
});
