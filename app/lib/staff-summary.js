import 'server-only';

import { query } from '@/app/lib/db';

async function safe(sql, params, fallback) {
  try {
    return await query(sql, params);
  } catch (error) {
    console.error('staff-summary query failed:', error?.message || error);
    return fallback;
  }
}

const n = (v) => Number(v || 0);

// Cheap counts shown as badges in the staff sidebar on every page.
export async function getNavBadges({ role }) {
  const [reports, regs] = await Promise.all([
    safe("SELECT COUNT(*) AS c FROM aed_reports WHERE status IN ('pending','in_progress')", [], [{ c: 0 }]),
    role === 'admin'
      ? safe("SELECT COUNT(*) AS c FROM staff_registration_requests WHERE status = 'pending'", [], [{ c: 0 }])
      : Promise.resolve([{ c: 0 }]),
  ]);
  return {
    openReports: n(reports[0]?.c),
    pendingRegistrations: n(regs[0]?.c),
  };
}

// Data for the staff home page ("งานที่รอคุณ").
export async function getStaffHomeSummary({ role }) {
  const isAdmin = role === 'admin';
  const [totals, openReports, noCoords, regs] = await Promise.all([
    safe(
      `SELECT
         (SELECT COUNT(*) FROM aed) AS aed_total,
         (SELECT COALESCE(SUM(status),0) FROM aed) AS aed_active,
         (SELECT COUNT(*) FROM health_facilities) AS fac_total,
         (SELECT COUNT(*) FROM dental_units) AS dental_total,
         (SELECT COUNT(*) FROM dental_units WHERE status = 1) AS dental_active,
         (SELECT COUNT(*) FROM health_stations) AS hs_total,
         (SELECT COUNT(*) FROM health_stations WHERE is_open = 1) AS hs_open`,
      [],
      [{}],
    ),
    safe(
      `SELECT r.id, r.report_type, r.status, r.created_at, a.location_name, a.district_name
       FROM aed_reports r
       LEFT JOIN aed a ON a.id = r.aed_id
       WHERE r.status IN ('pending','in_progress')
       ORDER BY FIELD(r.status,'pending','in_progress'), r.created_at DESC
       LIMIT 6`,
      [],
      [],
    ),
    safe(
      `SELECT id, location_name, district_name
       FROM aed
       WHERE lat IS NULL OR lon IS NULL
       ORDER BY district_name, location_name
       LIMIT 6`,
      [],
      [],
    ),
    isAdmin
      ? safe(
        `SELECT id, full_name, facility_name, position_name, source, created_at
         FROM staff_registration_requests
         WHERE status = 'pending'
         ORDER BY created_at DESC
         LIMIT 6`,
        [],
        [],
      )
      : Promise.resolve([]),
  ]);

  const [noCoordsCount, openReportsCount, regsCount] = await Promise.all([
    safe('SELECT COUNT(*) AS c FROM aed WHERE lat IS NULL OR lon IS NULL', [], [{ c: 0 }]),
    safe("SELECT COUNT(*) AS c FROM aed_reports WHERE status IN ('pending','in_progress')", [], [{ c: 0 }]),
    isAdmin
      ? safe("SELECT COUNT(*) AS c FROM staff_registration_requests WHERE status = 'pending'", [], [{ c: 0 }])
      : Promise.resolve([{ c: 0 }]),
  ]);

  const t = totals[0] || {};
  return {
    totals: {
      aed: n(t.aed_total), aedActive: n(t.aed_active),
      facilities: n(t.fac_total),
      dental: n(t.dental_total), dentalActive: n(t.dental_active),
      hs: n(t.hs_total), hsOpen: n(t.hs_open),
    },
    openReports: { count: n(openReportsCount[0]?.c), rows: openReports },
    aedNoCoords: { count: n(noCoordsCount[0]?.c), rows: noCoords },
    registrations: { count: n(regsCount[0]?.c), rows: regs },
  };
}
