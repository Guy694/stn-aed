import { NextResponse } from 'next/server';
import { query } from '@/app/lib/db';
import { requireReportAccess } from '@/app/lib/aed-report-auth';
import { parseFacilityId } from '@/app/lib/staff-facilities';

export async function GET(_request, { params }) {
  const { session, response } = await requireReportAccess();
  if (response) return response;
  const id = parseFacilityId((await params).id);
  if (!id) return NextResponse.json({ error: 'รหัสเครื่องไม่ถูกต้อง' }, { status: 400 });
  const [machine] = await query('SELECT id FROM aed WHERE id = ?', [id]);
  if (!machine) return NextResponse.json({ error: 'ไม่พบเครื่อง AED' }, { status: 404 });
  const [accounts, reports] = await Promise.all([
    query(`SELECT u.full_name AS reporter_name, f.name AS reporter_facility_name
      FROM users u LEFT JOIN health_facilities f ON f.id = u.facility_id WHERE u.id = ?`, [session.userId]),
    query(`SELECT r.id, UNIX_TIMESTAMP(r.created_at) AS created_at, r.report_type, r.description, r.status, r.reporter_name,
      f.name AS reporter_facility_name FROM aed_reports r
      LEFT JOIN health_facilities f ON f.id = r.reporter_facility_id
      WHERE r.aed_id = ? ORDER BY r.created_at DESC, r.id DESC`, [id]),
  ]);
  if (!accounts[0]) return NextResponse.json({ error: 'ไม่พบบัญชีผู้ใช้' }, { status: 401 });
  // Use the actual TIMESTAMP instant regardless of the pool's SQL session timezone.
  const history = reports.map((report) => ({ ...report, created_at: new Date(Number(report.created_at) * 1000) }));
  return NextResponse.json({ reports: history, reporter: accounts[0] }, { headers: { 'Cache-Control': 'private, no-store' } });
}
