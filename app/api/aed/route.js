import { NextResponse } from 'next/server';
import { query } from '@/app/lib/db';
import { requireModuleAccess } from '@/app/lib/auth-guards';
import { writeAuditLog } from '@/app/lib/audit-log';
import { validateAedPayload, ValidationError, validationResponse } from '@/app/lib/validators';
import { selectAedById, selectAedList } from './query';

// GET /api/aed — list all AED records
export async function GET() {
  try {
    const rows = await selectAedList();
    return NextResponse.json(rows);
  } catch (error) {
    console.error('Get AED error:', error);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในระบบ' }, { status: 500 });
  }
}

// POST /api/aed — create new AED record
export async function POST(request) {
  const { session, response } = await requireModuleAccess('manage_aed');
  if (response) return response;

  try {
    const payload = validateAedPayload(await request.json());

    const result = await query(
      `INSERT INTO aed (location_name, district_name, aed_affiliation, quantity, manager_name, manager_phone, lat, lon, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      [
        payload.location_name,
        payload.district_name,
        payload.aed_affiliation,
        payload.quantity,
        payload.manager_name,
        payload.manager_phone,
        payload.lat, payload.lon,
        payload.is_active,
      ]
    );

    const rows = await selectAedById(result.insertId);
    await writeAuditLog({
      request,
      session,
      action: 'create',
      entityType: 'aed',
      entityId: result.insertId,
      summary: `เพิ่มจุด AED ${payload.location_name}`,
      metadata: { district_name: payload.district_name, quantity: payload.quantity },
    });
    return NextResponse.json(rows[0], { status: 201 });
  } catch (error) {
    if (error instanceof ValidationError) return validationResponse(error);
    console.error('Create AED error:', error);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในระบบ' }, { status: 500 });
  }
}
