import { NextResponse } from 'next/server';
import { requireReportAccess } from '@/app/lib/aed-report-auth';
import { loadReports, loadReportOptions } from '@/app/lib/aed-report-data';
import { parseReportFilters } from '@/app/lib/aed-report-filters';
import { createReportWorkbook, reportWorkbookFilename } from '@/app/lib/aed-report-xlsx';

export async function GET(request) {
  try {
    const { response } = await requireReportAccess(true);
    if (response) return response;
    const input = request.nextUrl.searchParams;
    const [rows, options] = await Promise.all([loadReports(input, true), loadReportOptions()]);
    const now = new Date();
    const buffer = await createReportWorkbook(rows, parseReportFilters(input), options, now);
    return new Response(buffer, { headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="aed-reports.xlsx"; filename*=UTF-8''${encodeURIComponent(reportWorkbookFilename(now))}`,
      'Cache-Control': 'private, no-store',
    } });
  } catch (error) {
    console.error('Export reports error:', error);
    return NextResponse.json({ error: 'ส่งออกรายงานไม่สำเร็จ' }, { status: 500 });
  }
}
