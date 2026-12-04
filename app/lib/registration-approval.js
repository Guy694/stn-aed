export async function persistApprovedRegistration(query, { registration, requestId, reviewerId, facilityId }) {
  const insertResult = await query(
    `INSERT INTO users (username, password_hash, full_name, email, role, line_user_id, thaid_pid, facility_id)
     VALUES (?, ?, ?, ?, 'user', ?, ?, ?)`,
    [registration.username, registration.password_hash, registration.full_name,
      registration.email || null, registration.line_user_id || null, registration.thaid_pid || null, facilityId],
  );

  const userId = insertResult.insertId;
  const modules = ['map', 'dashboard', 'my_reports', 'manage_dental'];
  await query(
    `INSERT INTO user_module_permissions (user_id, module_key, is_enabled, updated_by)
     VALUES ${modules.map(() => '(?, ?, ?, ?)').join(', ')}`,
    modules.flatMap((moduleKey) => [userId, moduleKey, 1, reviewerId]),
  );

  const updated = await query(
    `UPDATE staff_registration_requests
     SET status = 'approved', reviewed_by = ?, reviewed_at = NOW(), user_id = ?
     WHERE id = ? AND status = 'pending'`,
    [reviewerId, userId, requestId],
  );
  if (updated.affectedRows !== 1) return null;
  return userId;
}