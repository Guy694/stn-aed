import 'server-only';

import { query } from '@/app/lib/db';

let registrationTableEnsured = false;

async function tableColumnExists(tableName, columnName) {
  const rows = await query(
    `SELECT COUNT(*) AS count
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = ?
       AND COLUMN_NAME = ?`,
    [tableName, columnName],
  );

  return Number(rows[0]?.count || 0) > 0;
}

async function tableIndexExists(tableName, indexName) {
  const rows = await query(
    `SELECT COUNT(*) AS count
     FROM information_schema.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = ?
       AND INDEX_NAME = ?`,
    [tableName, indexName],
  );

  return Number(rows[0]?.count || 0) > 0;
}

export async function ensureRegistrationRequestTable() {
  if (registrationTableEnsured) return;

  await query(`
    CREATE TABLE IF NOT EXISTS staff_registration_requests (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      source VARCHAR(20) NOT NULL DEFAULT 'form',
      line_user_id VARCHAR(191) NULL,
      thaid_pid VARCHAR(13) NULL,
      username VARCHAR(120) NOT NULL,
      full_name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NULL,
      phone VARCHAR(50) NULL,
      position_name VARCHAR(255) NULL,
      facility_name VARCHAR(255) NULL,
      note TEXT NULL,
      password_hash VARCHAR(255) NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'pending',
      reviewed_by BIGINT UNSIGNED NULL,
      reviewed_at DATETIME NULL,
      user_id BIGINT UNSIGNED NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_status_created (status, created_at),
      KEY idx_line_user_id (line_user_id),
      KEY idx_thaid_pid (thaid_pid),
      KEY idx_username (username)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  if (!(await tableColumnExists('staff_registration_requests', 'email'))) {
    await query(`
      ALTER TABLE staff_registration_requests
      ADD COLUMN email VARCHAR(255) NULL AFTER full_name
    `);
  }

  if (!(await tableColumnExists('staff_registration_requests', 'thaid_pid'))) {
    await query(`
      ALTER TABLE staff_registration_requests
      ADD COLUMN thaid_pid VARCHAR(13) NULL AFTER line_user_id
    `);
  }

  if (!(await tableIndexExists('staff_registration_requests', 'idx_thaid_pid'))) {
    await query(`
      ALTER TABLE staff_registration_requests
      ADD INDEX idx_thaid_pid (thaid_pid)
    `);
  }

  registrationTableEnsured = true;
}

export async function ensureUserEmailColumn() {
  if (await tableColumnExists('users', 'email')) return;

  await query(`
    ALTER TABLE users
    ADD COLUMN email VARCHAR(255) NULL AFTER full_name
  `);
}

export async function ensureUserThaiDColumn() {
  if (!(await tableColumnExists('users', 'thaid_pid'))) {
    const afterColumn = (await tableColumnExists('users', 'line_user_id')) ? 'line_user_id' : 'full_name';
    await query(`
      ALTER TABLE users
      ADD COLUMN thaid_pid VARCHAR(13) NULL AFTER ${afterColumn}
    `);
  }

  if (!(await tableIndexExists('users', 'uq_users_thaid_pid'))) {
    await query(`
      ALTER TABLE users
      ADD UNIQUE KEY uq_users_thaid_pid (thaid_pid)
    `);
  }
}

export async function ensureThaiDColumns() {
  await ensureRegistrationRequestTable();
  await ensureUserThaiDColumn();
}

export async function upsertPendingRegistration(payload) {
  await ensureRegistrationRequestTable();

  const {
    source = 'form',
    lineUserId = null,
    thaiDPid = null,
    username,
    fullName,
    email,
    phone = null,
    positionName = null,
    facilityName = null,
    note = null,
    passwordHash,
  } = payload;

  if (lineUserId || thaiDPid) {
    const existing = await query(
      `SELECT id
       FROM staff_registration_requests
       WHERE status = 'pending'
         AND (
           (? IS NOT NULL AND line_user_id = ?)
           OR (? IS NOT NULL AND thaid_pid = ?)
         )
       ORDER BY id DESC
       LIMIT 1`,
      [lineUserId, lineUserId, thaiDPid, thaiDPid],
    );

    if (existing.length > 0) {
      const id = existing[0].id;
      await query(
        `UPDATE staff_registration_requests
         SET source = ?, line_user_id = ?, thaid_pid = ?, username = ?, full_name = ?, email = ?, phone = ?, position_name = ?, facility_name = ?,
             note = ?, password_hash = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [source, lineUserId, thaiDPid, username, fullName, email, phone, positionName, facilityName, note, passwordHash, id],
      );
      return id;
    }
  }

  const result = await query(
    `INSERT INTO staff_registration_requests (
      source, line_user_id, thaid_pid, username, full_name, email, phone, position_name, facility_name, note, password_hash, status
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
    [source, lineUserId, thaiDPid, username, fullName, email, phone, positionName, facilityName, note, passwordHash],
  );

  return result.insertId;
}
