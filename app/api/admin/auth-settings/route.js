import { NextResponse } from 'next/server';

import { getLoginMethodSettings, setLoginMethodSettings } from '@/app/lib/app-settings';
import { requireAdmin } from '@/app/lib/auth-guards';
import { writeAuditLog } from '@/app/lib/audit-log';

export async function GET() {
  const { response } = await requireAdmin();
  if (response) return response;

  try {
    const settings = await getLoginMethodSettings();
    return NextResponse.json(settings);
  } catch (error) {
    console.error('Get admin auth settings error:', error);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในระบบ' }, { status: 500 });
  }
}

export async function PUT(request) {
  const { session, response } = await requireAdmin();
  if (response) return response;

  try {
    const body = await request.json();
    const previous = await getLoginMethodSettings();
    const next = await setLoginMethodSettings(
      {
        lineEnabled: Boolean(body?.lineEnabled),
        thaiDEnabled: Boolean(body?.thaiDEnabled),
      },
      session.userId,
    );

    await writeAuditLog({
      request,
      session,
      action: 'update_auth_settings',
      entityType: 'app_setting',
      entityId: 'login_methods',
      summary: 'แก้ไขการแสดงปุ่มเข้าสู่ระบบ LINE/ThaiD',
      metadata: { previous, next },
    });

    return NextResponse.json(next);
  } catch (error) {
    console.error('Update admin auth settings error:', error);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในระบบ' }, { status: 500 });
  }
}
