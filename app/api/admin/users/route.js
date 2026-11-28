import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';

import { ACTIVE_FACILITIES_SQL, resolveFacilityId } from '@/app/lib/staff-facilities';
import { query } from '@/app/lib/db';
import { requireAdmin } from '@/app/lib/auth-guards';
import { writeAuditLog } from '@/app/lib/audit-log';
import { ALL_MODULE_PERMISSION_KEYS } from '@/app/lib/modules';
import { ensureRegistrationRequestTable } from '@/app/lib/registration-requests';
import {
  ensureModulePermissionTable,
  getUserModulePermissions,
  setUserModulePermissions,
} from '@/app/lib/module-permissions';

export async function GET() {
  const { response } = await requireAdmin();
  if (response) return response;

  try {
    await ensureModulePermissionTable();
    await ensureRegistrationRequestTable();

    const users = await query(
      `SELECT
         u.id,
         u.username,
         u.full_name,
         u.role,
         u.facility_id,
         f.name AS facility_name,
         registration.facility_name AS registration_facility_name,
         registration.position_name,
         registration.source AS registration_source
       FROM users u
       LEFT JOIN health_facilities f ON f.id = u.facility_id
       LEFT JOIN (
         SELECT current_registration.user_id, current_registration.facility_name, current_registration.position_name, current_registration.source
         FROM staff_registration_requests current_registration
         INNER JOIN (
           SELECT user_id, MAX(id) AS latest_id
           FROM staff_registration_requests
           WHERE user_id IS NOT NULL AND status = 'approved'
           GROUP BY user_id
         ) latest_registration ON latest_registration.latest_id = current_registration.id
       ) registration ON registration.user_id = u.id
       ORDER BY u.role DESC, u.id ASC`,
    );

    const withPermissions = await Promise.all(
      users.map(async (user) => ({
        ...user,
        module_permissions: await getUserModulePermissions(user.id, user.role),
      })),
    );

    return NextResponse.json({
      moduleKeys: ALL_MODULE_PERMISSION_KEYS,
      users: withPermissions,
      facilities: await query(ACTIVE_FACILITIES_SQL),
    });
  } catch (error) {
    console.error('Get admin users error:', error);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในระบบ' }, { status: 500 });
  }
}

export async function POST(request) {
  const { session, response } = await requireAdmin();
  if (response) return response;

  try {
    const body = await request.json();
    const username = String(body?.username || '').trim();
    const fullName = String(body?.full_name || '').trim();
    const password = String(body?.password || '');
    const role = body?.role === 'admin' ? 'admin' : 'user';

    if (!username || !fullName || !password) {
      return NextResponse.json({ error: 'กรุณากรอกชื่อผู้ใช้ ชื่อ-นามสกุล และรหัสผ่าน' }, { status: 400 });
    }

    if (username.length > 120 || fullName.length > 255 || password.length < 6) {
      return NextResponse.json({ error: 'ข้อมูลไม่ถูกต้อง (รหัสผ่านต้องอย่างน้อย 6 ตัวอักษร)' }, { status: 400 });
    }

    const facilityId = await resolveFacilityId(query, body?.facility_id ?? null);
    if (facilityId === undefined) return NextResponse.json({ error: 'ไม่พบหน่วยบริการที่เปิดใช้งาน' }, { status: 400 });

    const passwordHash = await bcrypt.hash(password, 10);

    const result = await query(
      `INSERT INTO users (username, full_name, password_hash, role, facility_id)
       VALUES (?, ?, ?, ?, ?)`,
      [username, fullName, passwordHash, role, facilityId],
    );

    const userId = result.insertId;

    if (role !== 'admin') {
      await setUserModulePermissions(
        userId,
        Object.fromEntries(ALL_MODULE_PERMISSION_KEYS.map((key) => [key, false])),
        session.userId,
      );
    }

    const users = await query(
      `SELECT id, username, full_name, role, facility_id
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [userId],
    );

    const createdUser = users[0];

    await writeAuditLog({
      request,
      session,
      action: 'create',
      entityType: 'user',
      entityId: userId,
      summary: `เพิ่มผู้ใช้งาน ${username}`,
      metadata: { role, facility_id: facilityId },
    });

    return NextResponse.json({
      user: {
        ...createdUser,
        module_permissions: await getUserModulePermissions(createdUser.id, createdUser.role),
      },
    }, { status: 201 });
  } catch (error) {
    if (error?.code === 'ER_DUP_ENTRY') {
      return NextResponse.json({ error: 'ชื่อผู้ใช้นี้ถูกใช้งานแล้ว' }, { status: 409 });
    }

    console.error('Create admin user error:', error);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในระบบ' }, { status: 500 });
  }
}
