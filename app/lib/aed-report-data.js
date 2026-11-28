import 'server-only';
import { getPool, query } from './db';
import { buildReportWhere, parseReportFilters } from './aed-report-filters';

export async function loadReports(input, canManage) {
  const { where, params } = buildReportWhere(parseReportFilters(canManage ? input : null));
  // MySQL TIMESTAMP comparisons use the connection session timezone. mysql2's
  // timezone option handles JS decoding only; set the SQL session explicitly.
  const connection = await getPool().getConnection();
  try {
    await connection.query("SET time_zone = '+07:00'");
    const [rows] = await connection.execute(`SELECT r.id, r.aed_id, r.reporter_name,
      r.reporter_facility_id, f.name AS reporter_facility_name,
      r.report_type, r.description, r.status, r.resolved_at, r.created_at,
      a.location_name, a.district_name${canManage ? ', r.admin_note, r.reporter_phone, r.notified_at, r.updated_at, a.manager_name, a.manager_phone' : ''}
      FROM aed_reports r JOIN aed a ON a.id = r.aed_id
      LEFT JOIN health_facilities f ON f.id = r.reporter_facility_id
      ${where} ORDER BY r.created_at DESC, r.id DESC`, params);
    return rows;
  } finally { connection.release(); }
}

export async function loadReportOptions() {
  const [districts, facilities] = await Promise.all([
    query("SELECT DISTINCT district_name FROM aed WHERE district_name IS NOT NULL AND district_name <> '' ORDER BY district_name"),
    query(`SELECT DISTINCT r.reporter_facility_id AS id, f.name, f.district_name
      FROM aed_reports r LEFT JOIN health_facilities f ON f.id = r.reporter_facility_id
      WHERE r.reporter_facility_id IS NOT NULL ORDER BY f.name, r.reporter_facility_id`),
  ]);
  return { districts: districts.map((d) => d.district_name), facilities };
}
