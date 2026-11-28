import { NextResponse } from 'next/server';
import { requireReportAccess } from '@/app/lib/aed-report-auth';
import { loadReports, loadReportOptions } from '@/app/lib/aed-report-data';

export async function GET(request) {
  try {
    const { response, canManage } = await requireReportAccess();
    if (response) return response;
    const params = request.nextUrl.searchParams;
    const rows = await loadReports(params, canManage);
    const body = canManage && params.get('includeOptions') === '1'
      ? { rows, options: await loadReportOptions() } : rows;
    return NextResponse.json(body, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Get reports error:', error);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในระบบ' }, { status: 500 });
  }
}
