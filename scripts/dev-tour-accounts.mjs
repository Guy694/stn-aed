// Dev-only test accounts for checking the staff UI / guided tour per permission set.
//
//   TOUR_TEST_PASSWORD='...' node scripts/dev-tour-accounts.mjs create
//   node scripts/dev-tour-accounts.mjs delete
//
// Refuses to run unless DB_HOST is localhost/127.0.0.1. Never run against the server.
import 'dotenv/config';

import bcrypt from 'bcryptjs';
import mysql from 'mysql2/promise';

const ACCOUNTS = [
  { username: 'tour_test_none', fullName: 'ทดสอบทัวร์ ไม่มีสิทธิ์', role: 'user', modules: [] },
  { username: 'tour_test_reports', fullName: 'ทดสอบทัวร์ รายงานปัญหา', role: 'user', modules: ['my_reports'] },
  { username: 'tour_test_aed', fullName: 'ทดสอบทัวร์ จัดการ AED', role: 'user', modules: ['manage_aed'] },
  {
    username: 'tour_test_mixed',
    fullName: 'ทดสอบทัวร์ หลายสิทธิ์',
    role: 'user',
    modules: ['map', 'dashboard', 'my_reports', 'manage_dental', 'manage_health_stations'],
  },
  { username: 'tour_test_admin', fullName: 'ทดสอบทัวร์ ผู้ดูแลระบบ', role: 'admin', modules: [] },
  // Typical service-unit staff
  {
    username: 'tour_test_staff1',
    fullName: 'เจ้าหน้าที่ทดสอบ รพ.สต.',
    role: 'user',
    modules: ['map', 'dashboard', 'my_reports'],
  },
  {
    username: 'tour_test_staff2',
    fullName: 'เจ้าหน้าที่ทดสอบ โรงพยาบาล',
    role: 'user',
    modules: ['map', 'dashboard', 'my_reports', 'manage_aed'],
  },
];

const USERNAMES = ACCOUNTS.map((a) => a.username);

function fail(message) {
  console.error(message);
  process.exit(1);
}

const action = process.argv[2];
if (action !== 'create' && action !== 'delete') {
  fail('Usage: node scripts/dev-tour-accounts.mjs <create|delete>');
}

const host = (process.env.DB_HOST || '').trim();
if (host !== 'localhost' && host !== '127.0.0.1') {
  fail(`Refusing to run: DB_HOST must be localhost or 127.0.0.1 (got "${host || '(empty)'}").`);
}

const db = await mysql.createConnection({
  host,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  charset: 'utf8mb4',
});

async function create() {
  const password = process.env.TOUR_TEST_PASSWORD;
  if (!password) fail('TOUR_TEST_PASSWORD is required for create.');
  const hash = await bcrypt.hash(password, 10);

  for (const account of ACCOUNTS) {
    await db.execute(
      `INSERT INTO users (username, password_hash, full_name, role)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash),
         full_name = VALUES(full_name), role = VALUES(role)`,
      [account.username, hash, account.fullName, account.role],
    );
    const [[user]] = await db.execute('SELECT id FROM users WHERE username = ?', [account.username]);
    await db.execute('DELETE FROM user_module_permissions WHERE user_id = ?', [user.id]);
    for (const moduleKey of account.modules) {
      await db.execute(
        'INSERT INTO user_module_permissions (user_id, module_key, is_enabled) VALUES (?, ?, 1)',
        [user.id, moduleKey],
      );
    }
    console.log(`created ${account.username} (id ${user.id}, ${account.role}) modules: ${account.modules.join(', ') || '—'}`);
  }
}

async function remove() {
  const placeholders = USERNAMES.map(() => '?').join(', ');
  const [users] = await db.execute(
    `SELECT id, username, full_name FROM users WHERE username IN (${placeholders})`,
    USERNAMES,
  );
  if (users.length === 0) {
    console.log('No tour test accounts found.');
    return;
  }
  const ids = users.map((u) => u.id);
  const idMarks = ids.map(() => '?').join(', ');
  // Keep legacy cleanup limited to reports without an account attribution.
  const names = users.flatMap((u) => [u.username, u.full_name]);
  const nameMarks = names.map(() => '?').join(', ');

  const [reports] = await db.execute(`DELETE FROM aed_reports WHERE reporter_user_id IN (${idMarks}) OR (reporter_user_id IS NULL AND reporter_name IN (${nameMarks}))`, [...ids, ...names]);
  const [perms] = await db.execute(`DELETE FROM user_module_permissions WHERE user_id IN (${idMarks})`, ids);
  const [deleted] = await db.execute(`DELETE FROM users WHERE id IN (${idMarks})`, ids);
  console.log(
    `deleted users: ${deleted.affectedRows}, permission rows: ${perms.affectedRows}, aed_reports: ${reports.affectedRows}`,
  );
}

try {
  if (action === 'create') await create();
  else await remove();
} finally {
  await db.end();
}
