import { NextResponse } from 'next/server';
import { query } from '@/app/lib/db';
import { requireReportAccess } from '@/app/lib/aed-report-auth';

export async function GET() {
  const { response } = await requireReportAccess();
  if (response) return response;
  const rows = await query(`SELECT aed_id, COUNT(*) AS open_report_count FROM aed_reports
    WHERE status IN ('pending', 'in_progress') GROUP BY aed_id`);
  return NextResponse.json(Object.fromEntries(rows.map((r) => [r.aed_id, r.open_report_count])),
    { headers: { 'Cache-Control': 'private, no-store' } });
}
