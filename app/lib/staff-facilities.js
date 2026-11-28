export function parseFacilityId(value) {
  if (value === '' || value === null) return null;
  if (typeof value !== 'number' && !(typeof value === 'string' && /^\d+$/.test(value))) return undefined;
  const id = Number(value);
  return Number.isInteger(id) && id > 0 && id <= 2147483647 ? id : undefined;
}

export function matchFacilityId(name, facilities) {
  const trimmed = (name || '').trim();
  if (!trimmed) return null;
  const matches = facilities.filter((facility) => facility.name.trim() === trimmed);
  return matches.length === 1 ? matches[0].id : null;
}

export async function resolveFacilityId(query, value) {
  const id = parseFacilityId(value);
  if (id == null) return id;
  const [facility] = await query('SELECT id FROM health_facilities WHERE id = ? AND is_active = 1', [id]);
  return facility?.id;
}

export const ACTIVE_FACILITIES_SQL = 'SELECT id, name, district_name FROM health_facilities WHERE is_active = 1 ORDER BY district_name, name, id';
