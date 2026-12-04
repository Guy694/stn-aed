import { NextResponse } from 'next/server';

import { resolveFacilityId } from '@/app/lib/staff-facilities';
import { getPool, query } from '@/app/lib/db';
import { requireAdmin } from '@/app/lib/auth-guards';
import { ensureRegistrationRequestTable, ensureThaiDColumns, ensureUserEmailColumn } from '@/app/lib/registration-requests';
import { writeAuditLog } from '@/app/lib/audit-log';
import { sendRegistrationApprovedEmail } from '@/app/lib/email';
import { ensureModulePermissionTable } from '@/app/lib/module-permissions';
import { persistApprovedRegistration } from '@/app/lib/registration-approval';

export async function POST(request, { params }) {
  const { session, response } = await requireAdmin();
  if (response) return response;

  try {
    await ensureRegistrationRequestTable();
    await ensureUserEmailColumn();
    await ensureThaiDColumns();

    const { id } = await params;
    const requestId = Number(id);
    if (!Number.isFinite(requestId) || requestId <= 0) {
      return NextResponse.json({ error: 'request id ไม่ถูกต้อง' }, { status: 400 });
    }

    const requests = await query(
      `SELECT id, source, line_user_id, thaid_pid, username, full_name, email, password_hash, status
       FROM staff_registration_requests
       WHERE id = ?
       LIMIT 1`,
      [requestId],
    );

    if (requests.length === 0) {
      return NextResponse.json({ error: 'ไม่พบคำขอ' }, { status: 404 });
    }

    const registration = requests[0];
    if (registration.status !== 'pending') {
      return NextResponse.json({ error: 'คำขอนี้ถูกดำเนินการแล้ว' }, { status: 409 });
    }

    const existingByUsername = await query('SELECT id FROM users WHERE username = ? LIMIT 1', [registration.username]);
    if (existingByUsername.length > 0) {
      return NextResponse.json({ error: 'ชื่อผู้ใช้นี้มีอยู่ในระบบแล้ว' }, { status: 409 });
    }

    const existingByFullName = await query(
      `SELECT id
       FROM users
       WHERE TRIM(full_name) = ?
       LIMIT 1`,
      [String(registration.full_name || '').trim()],
    );
    if (existingByFullName.length > 0) {
      return NextResponse.json({ error: 'พบบัญชีชื่อนี้ในระบบแล้ว ไม่สามารถอนุมัติคำขอนี้ได้' }, { status: 409 });
    }

    const existingByLine = registration.line_user_id
      ? await query('SELECT id FROM users WHERE line_user_id = ? LIMIT 1', [registration.line_user_id])
      : [];

    if (existingByLine.length > 0) {
      return NextResponse.json({ error: 'LINE นี้ผูกกับผู้ใช้อื่นแล้ว' }, { status: 409 });
    }

    const existingByThaiD = registration.thaid_pid
      ? await query('SELECT id FROM users WHERE thaid_pid = ? LIMIT 1', [registration.thaid_pid])
      : [];

    if (existingByThaiD.length > 0) {
      return NextResponse.json({ error: 'ThaiD นี้ผูกกับผู้ใช้อื่นแล้ว' }, { status: 409 });
    }

    const body = await request.json().catch(() => null);
    const facilityId = await resolveFacilityId(query, body?.facility_id ?? null);
    if (facilityId === undefined) return NextResponse.json({ error: 'ไม่พบหน่วยบริการที่เปิดใช้งาน' }, { status: 400 });

    await ensureModulePermissionTable();
    const connection = await getPool().getConnection();
    let userId;
    try {
      await connection.beginTransaction();
      userId = await persistApprovedRegistration(
        async (sql, params) => (await connection.execute(sql, params))[0],
        { registration, requestId, reviewerId: session.userId, facilityId },
      );
      if (userId === null) {
        await connection.rollback();
        return NextResponse.json({ error: 'คำขอนี้ถูกดำเนินการแล้ว' }, { status: 409 });
      }
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

    let approvalEmail = { skipped: true, reason: 'No email on registration request' };
    if (registration.email) {
      try {
        approvalEmail = await sendRegistrationApprovedEmail({
          to: registration.email,
          fullName: registration.full_name,
          username: registration.username,
        });
      } catch (emailError) {
        console.error('Send registration approval email error:', emailError);
        approvalEmail = { sent: false, error: emailError.message || 'ส่งอีเมลไม่สำเร็จ' };
      }
    }

    await writeAuditLog({
      request,
      session,
      action: 'approve_registration',
      entityType: 'registration_request',
      entityId: requestId,
      summary: `อนุมัติคำขอลงทะเบียน ${registration.username}`,
      metadata: {
        source: registration.source,
        createdUserId: userId,
        facility_id: facilityId,
        approvalEmail,
      },
    });

    return NextResponse.json({ success: true, userId, approvalEmail });
  } catch (error) {
    console.error('Approve registration error:', error);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในระบบ' }, { status: 500 });
  }
}
