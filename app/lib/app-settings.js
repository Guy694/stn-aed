import 'server-only';

import { query } from '@/app/lib/db';

const LOGIN_METHOD_DEFAULTS = {
  line_enabled: true,
  thaid_enabled: true,
};

let appSettingsTableReady = false;

export async function ensureAppSettingsTable() {
  if (appSettingsTableReady) return;

  await query(`
    CREATE TABLE IF NOT EXISTS app_settings (
      setting_key VARCHAR(120) NOT NULL,
      setting_value TEXT NULL,
      updated_by BIGINT UNSIGNED NULL,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (setting_key),
      INDEX idx_app_settings_updated_at (updated_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  appSettingsTableReady = true;
}

function booleanFromSetting(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  if (value === true || value === 1 || value === '1' || value === 'true') return true;
  if (value === false || value === 0 || value === '0' || value === 'false') return false;
  return fallback;
}

export async function getLoginMethodSettings() {
  await ensureAppSettingsTable();

  const rows = await query(
    `SELECT setting_key, setting_value
     FROM app_settings
     WHERE setting_key IN ('line_enabled', 'thaid_enabled')`,
  );

  const values = Object.fromEntries(rows.map((row) => [row.setting_key, row.setting_value]));

  return {
    lineEnabled: booleanFromSetting(values.line_enabled, LOGIN_METHOD_DEFAULTS.line_enabled),
    thaiDEnabled: booleanFromSetting(values.thaid_enabled, LOGIN_METHOD_DEFAULTS.thaid_enabled),
  };
}

export async function setLoginMethodSettings(settings, updatedBy = null) {
  await ensureAppSettingsTable();

  const nextSettings = {
    line_enabled: settings.lineEnabled ? '1' : '0',
    thaid_enabled: settings.thaiDEnabled ? '1' : '0',
  };

  await Promise.all(
    Object.entries(nextSettings).map(([key, value]) =>
      query(
        `INSERT INTO app_settings (setting_key, setting_value, updated_by)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE
           setting_value = VALUES(setting_value),
           updated_by = VALUES(updated_by),
           updated_at = CURRENT_TIMESTAMP`,
        [key, value, updatedBy],
      ),
    ),
  );

  return getLoginMethodSettings();
}
