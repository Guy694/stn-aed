import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

import { query } from '@/app/lib/db';
import { ensureRegistrationRequestTable, ensureThaiDColumns, upsertPendingRegistration } from '@/app/lib/registration-requests';
import { checkRateLimit, rateLimitResponse } from '@/app/lib/rate-limit';
import { recordRateLimitEvent, recordRegistrationRequestEvent } from '@/app/lib/security-events';
import { isActiveStaffPositionName } from '@/app/lib/staff-positions';
import { getLoginMethodSettings } from '@/app/lib/app-settings';

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function readJsonCookie(cookieStore, name) {
  const raw = cookieStore.get(name)?.value;
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function normalizeFullName(value) {
  return String(value || '').trim().replace(/\s+/g, ' ');
}

export async function POST(request) {
  const rateLimitOptions = {
    keyPrefix: 'auth-register',
    limit: 5,
    windowMs: 10 * 60 * 1000,
  };
  const rateLimit = checkRateLimit(request, rateLimitOptions);
  if (rateLimit.limited) {
    await recordRateLimitEvent({
      request,
      ...rateLimitOptions,
      summary: 'มีการส่งคำขอลงทะเบียนถี่เกินกำหนด',
    });
    return rateLimitResponse(rateLimit);
  }

  try {
    const body = await request.json();

    const username = String(body?.username || '').trim();
    const fullName = normalizeFullName(body?.full_name);
    const email = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');
    const phone = String(body?.phone || '').trim() || null;
    const positionName = String(body?.position_name || '').trim() || null;
    const facilityId = Number(body?.facility_id || 0);
    let facilityName = String(body?.facility_name || '').trim() || null;
    const note = String(body?.note || '').trim() || null;
    const source = body?.source === 'line' ? 'line' : body?.source === 'thaid' ? 'thaid' : 'form';
    const lineUserId = body?.line_user_id ? String(body.line_user_id).trim() : null;
    const thaiDPid = body?.thaid_pid ? String(body.thaid_pid).replace(/\D/g, '') : null;

    if (source !== 'form') {
      const settings = await getLoginMethodSettings();
      if (source === 'line' && !settings.lineEnabled) {
        return NextResponse.json({ error: 'ผู้ดูแลระบบปิดการลงทะเบียนด้วย LINE ชั่วคราว' }, { status: 403 });
      }
      if (source === 'thaid' && !settings.thaiDEnabled) {
        return NextResponse.json({ error: 'ผู้ดูแลระบบปิดการลงทะเบียนด้วย ThaiD ชั่วคราว' }, { status: 403 });
      }
    }

    if (!username || !fullName || !email || !password) {
      return NextResponse.json({ error: 'กรุณากรอกชื่อผู้ใช้ ชื่อ-นามสกุล อีเมล และรหัสผ่าน' }, { status: 400 });
    }

    if (!isValidEmail(email)) {
      return NextResponse.json({ error: 'รูปแบบอีเมลไม่ถูกต้อง' }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ error: 'รหัสผ่านต้องอย่างน้อย 6 ตัวอักษร' }, { status: 400 });
    }

    if (source === 'thaid') {
      const cookieStore = await cookies();
      const thaiDDraft = readJsonCookie(cookieStore, 'thaid_register_draft');
      if (!thaiDPid || thaiDPid.length !== 13 || thaiDDraft?.thaid_pid !== thaiDPid) {
        return NextResponse.json({ error: 'กรุณายืนยันตัวตนด้วย ThaiD ก่อนลงทะเบียน' }, { status: 400 });
      }
    }

    if (!positionName || !(await isActiveStaffPositionName(positionName))) {
      return NextResponse.json({ error: 'กรุณาเลือกตำแหน่งเจ้าหน้าที่จากรายการ' }, { status: 400 });
    }

    if (!Number.isFinite(facilityId) || facilityId <= 0) {
      return NextResponse.json({ error: 'กรุณาเลือกหน่วยบริการที่สังกัด' }, { status: 400 });
    }

    const facilities = await query(
      `SELECT name
       FROM health_facilities
       WHERE id = ? AND is_active = 1
       LIMIT 1`,
      [facilityId],
    );
    if (facilities.length === 0) {
      return NextResponse.json({ error: 'ไม่พบหน่วยบริการที่เลือก หรือหน่วยบริการไม่เปิดใช้งาน' }, { status: 400 });
    }
    facilityName = facilities[0].name;

    const users = await query('SELECT id FROM users WHERE username = ? LIMIT 1', [username]);
    if (users.length > 0) {
      return NextResponse.json({ error: 'ชื่อผู้ใช้นี้ถูกใช้งานแล้ว' }, { status: 409 });
    }

    const usersByFullName = await query(
      `SELECT id, username
       FROM users
       WHERE TRIM(full_name) = ?
       LIMIT 1`,
      [fullName],
    );
    if (usersByFullName.length > 0) {
      return NextResponse.json(
        { error: 'พบบัญชีชื่อนี้ในระบบแล้ว กรุณาเข้าสู่ระบบหรือแจ้งผู้ดูแลระบบ' },
        { status: 409 },
      );
    }

    await ensureRegistrationRequestTable();
    if (source === 'thaid') {
      await ensureThaiDColumns();
    }

    const pendingByFullName = await query(
      `SELECT id, username, line_user_id, thaid_pid
       FROM staff_registration_requests
       WHERE TRIM(full_name) = ? AND status = 'pending'
       LIMIT 1`,
      [fullName],
    );
    const pendingFullName = pendingByFullName[0];
    const isSameLineNamePending = source === 'line' && lineUserId && pendingFullName?.line_user_id === lineUserId;
    const isSameThaiDNamePending = source === 'thaid' && thaiDPid && pendingFullName?.thaid_pid === thaiDPid;
    if (pendingFullName && !isSameLineNamePending && !isSameThaiDNamePending) {
      return NextResponse.json(
        { error: 'พบบัญชีชื่อนี้อยู่ระหว่างรออนุมัติแล้ว' },
        { status: 409 },
      );
    }

    const pendingByUsername = await query(
      `SELECT id, line_user_id, thaid_pid
       FROM staff_registration_requests
       WHERE username = ? AND status = 'pending'
       LIMIT 1`,
      [username],
    );
    const pendingUsername = pendingByUsername[0];
    const isSameLinePending = source === 'line' && lineUserId && pendingUsername?.line_user_id === lineUserId;
    const isSameThaiDPending = source === 'thaid' && thaiDPid && pendingUsername?.thaid_pid === thaiDPid;
    if (pendingUsername && !isSameLinePending && !isSameThaiDPending) {
      return NextResponse.json({ error: 'มีคำขอลงทะเบียนนี้อยู่ระหว่างรออนุมัติแล้ว' }, { status: 409 });
    }

    if (source === 'thaid') {
      const usersByThaiD = await query('SELECT id FROM users WHERE thaid_pid = ? LIMIT 1', [thaiDPid]);
      if (usersByThaiD.length > 0) {
        return NextResponse.json({ error: 'ThaiD นี้ผูกกับผู้ใช้งานในระบบแล้ว' }, { status: 409 });
      }
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const requestId = await upsertPendingRegistration({
      source,
      lineUserId,
      thaiDPid: source === 'thaid' ? thaiDPid : null,
      username,
      fullName,
      email,
      phone,
      positionName,
      facilityName,
      note,
      passwordHash,
    });

    await recordRegistrationRequestEvent({
      request,
      requestId,
      registration: {
        source,
        lineUserId,
        username,
        fullName,
        email,
        phone,
        positionName,
        facilityName,
      },
    });

    return NextResponse.json({
      success: true,
      requestId,
      message: 'ส่งคำขอลงทะเบียนเรียบร้อย รอแอดมินอนุมัติ',
    });
  } catch (error) {
    console.error('Register request error:', error);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในระบบ' }, { status: 500 });
  }
}
