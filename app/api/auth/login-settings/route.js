import { NextResponse } from 'next/server';

import { getLoginMethodSettings } from '@/app/lib/app-settings';

export async function GET() {
  try {
    const settings = await getLoginMethodSettings();
    return NextResponse.json(settings);
  } catch (error) {
    console.error('Get login settings error:', error);
    return NextResponse.json(
      { lineEnabled: false, thaiDEnabled: false, error: 'เกิดข้อผิดพลาดในระบบ' },
      { status: 500 },
    );
  }
}
