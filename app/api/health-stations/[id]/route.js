import { NextResponse } from 'next/server';
import { query } from '@/app/lib/db';
import { requireModuleAccess } from '@/app/lib/auth-guards';
import { writeAuditLog } from '@/app/lib/audit-log';
import { validateHealthStationPayload, ValidationError, validationResponse } from '@/app/lib/validators';

// GET /api/health-stations/[id]
export async function GET(_req, { params }) {
  const { id } = await params;
  try {
    const rows = await query(
      `SELECT *, CAST(lat AS DOUBLE) AS lat, CAST(lon AS DOUBLE) AS lon
       FROM health_stations WHERE id = ?`,
      [id],
    );
    if (!rows.length) return NextResponse.json({ error: 'ไม่พบข้อมูล' }, { status: 404 });
    return NextResponse.json(rows[0]);
  } catch (error) {
    console.error('Get health station error:', error);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในระบบ' }, { status: 500 });
  }
}

// PUT /api/health-stations/[id] — อัปเดต
export async function PUT(request, { params }) {
  const { session, response } = await requireModuleAccess('manage_health_stations');
  if (response) return response;

  const { id } = await params;
  try {
    const payload = validateHealthStationPayload(await request.json());

    await query(
      `UPDATE health_stations SET
        facility_code = ?, station_name = ?, service_unit_type = ?,
        district_name = ?, tambon_name = ?, target_area = ?,
        station_type = ?, is_pilot = ?, portable_equipment = ?,
        bp_monitor_status = ?, has_bp_monitor = ?,
        dtx_status = ?, has_dtx = ?,
        scale_status = ?, has_scale = ?,
        height_meter_status = ?, has_height_meter = ?,
        waist_tape_status = ?, has_waist_tape = ?,
        pulse_oximeter_status = ?, has_pulse_oximeter = ?,
        telemedicine_device_status = ?, has_telemedicine_device = ?,
        id_card_reader_status = ?, has_id_card_reader = ?,
        internet_status = ?, has_internet = ?,
        has_educational_materials = ?,
        has_aom_assigned = ?, aom_schedule = ?,
        is_open = ?, open_hours = ?,
        lat = ?, lon = ?, surveyor = ?, surveyed_at = ?, notes = ?
       WHERE id = ?`,
      [
        payload.facility_code, payload.station_name, payload.service_unit_type,
        payload.district_name, payload.tambon_name, payload.target_area,
        payload.station_type, payload.is_pilot,
        payload.portable_equipment,
        payload.bp_monitor_status, payload.has_bp_monitor,
        payload.dtx_status, payload.has_dtx,
        payload.scale_status, payload.has_scale,
        payload.height_meter_status, payload.has_height_meter,
        payload.waist_tape_status, payload.has_waist_tape,
        payload.pulse_oximeter_status, payload.has_pulse_oximeter,
        payload.telemedicine_device_status, payload.has_telemedicine_device,
        payload.id_card_reader_status, payload.has_id_card_reader,
        payload.internet_status, payload.has_internet,
        payload.has_educational_materials,
        payload.has_aom_assigned, payload.aom_schedule,
        payload.is_open, payload.open_hours,
        payload.lat, payload.lon, payload.surveyor, payload.surveyed_at, payload.notes,
        id,
      ],
    );

    const [updated] = await query('SELECT * FROM health_stations WHERE id = ?', [id]);
    await writeAuditLog({
      request,
      session,
      action: 'update',
      entityType: 'health_station',
      entityId: id,
      summary: `แก้ไข Health Station ${payload.station_name}`,
      metadata: { district_name: payload.district_name, station_type: payload.station_type },
    });
    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof ValidationError) return validationResponse(error);
    console.error('Update health station error:', error);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในระบบ' }, { status: 500 });
  }
}

// DELETE /api/health-stations/[id]
export async function DELETE(request, { params }) {
  const { session, response } = await requireModuleAccess('manage_health_stations');
  if (response) return response;

  const { id } = await params;
  try {
    const [existing] = await query('SELECT station_name FROM health_stations WHERE id = ?', [id]);
    await query('DELETE FROM health_stations WHERE id = ?', [id]);
    await writeAuditLog({
      request,
      session,
      action: 'delete',
      entityType: 'health_station',
      entityId: id,
      summary: `ลบ Health Station ${existing?.station_name || id}`,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete health station error:', error);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในระบบ' }, { status: 500 });
  }
}
