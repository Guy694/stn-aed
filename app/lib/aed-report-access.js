export function reportAccess(role, permissions = {}) {
  const canManage = role === 'admin' || Boolean(permissions.manage_aed);
  return { canManage, canReport: canManage || Boolean(permissions.my_reports) };
}

export function reportInsertValues(aedId, account, body) {
  const text = (value, length) => typeof value === 'string' ? value.trim().slice(0, length) || null : null;
  return [aedId, account.id, account.facility_id ?? null, account.full_name,
    text(body.reporter_phone, 50), body.report_type, text(body.description, 2000)];
}
