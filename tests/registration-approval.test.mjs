import { test } from 'node:test';
import assert from 'node:assert/strict';

import { persistApprovedRegistration } from '../app/lib/registration-approval.js';
import { buildStaffNav } from '../app/lib/staff-nav.js';

test('approval persists exactly the four initial staff permissions and shows their menus', async () => {
  const permissions = {};
  let approval;
  const query = async (sql, params) => {
    if (sql.startsWith('INSERT INTO users')) return { insertId: 81 };
    if (sql.startsWith('INSERT INTO user_module_permissions')) {
      assert.equal(params.length, 16);
      for (let i = 0; i < params.length; i += 4) {
        const [user, module, enabled, reviewer] = params.slice(i, i + 4);
        assert.equal(user, 81);
        assert.equal(reviewer, 12);
        permissions[module] = Boolean(enabled);
      }
      return { affectedRows: 4 };
    }
    if (sql.startsWith('UPDATE staff_registration_requests')) {
      approval = params;
      return { affectedRows: 1 };
    }
    assert.fail(`Unexpected SQL: ${sql}`);
  };

  const userId = await persistApprovedRegistration(query, {
    registration: { username: 'demo', password_hash: 'fixture', full_name: 'Demo User' },
    requestId: 43, reviewerId: 12, facilityId: null,
  });

  assert.equal(userId, 81);
  assert.deepEqual(approval, [12, 81, 43]);
  assert.deepEqual(permissions, { map: true, dashboard: true, my_reports: true, manage_dental: true });
  const nav = buildStaffNav({ role: 'user', permissions }).flatMap(({ items }) => items.map(({ key }) => key));
  assert.deepEqual(nav.filter((key) => !['home', 'help'].includes(key)).sort(), ['dashboard', 'manage_dental', 'map', 'my_reports']);
});