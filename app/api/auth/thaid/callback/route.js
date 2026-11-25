import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { decodeJwt } from 'jose';

import { query } from '@/app/lib/db';
import { ensureRegistrationRequestTable, ensureThaiDColumns } from '@/app/lib/registration-requests';
import { createSession } from '@/app/lib/session';
import { getLoginMethodSettings } from '@/app/lib/app-settings';

const THAID_TOKEN_URL = process.env.THAID_TOKEN_URL?.trim()
  || 'https://imauth.bora.dopa.go.th/api/v2/oauth2/token/';

function getRequestOrigin(request) {
  const forwardedHost = request.headers.get('x-forwarded-host');
  const forwardedProto = request.headers.get('x-forwarded-proto');
  const host = forwardedHost || request.headers.get('host');
  const requestUrl = new URL(request.url);
  if (host) return `${forwardedProto || requestUrl.protocol.replace(':', '')}://${host}`;
  return requestUrl.origin;
}

function thaiDRedirectUri(request) {
  const configured = process.env.THAID_REDIRECT_URI?.trim();
  if (configured && configured.toLowerCase() !== 'auto') return configured;

  const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\/+$/, '');
  return `${getRequestOrigin(request)}${basePath}/api/auth/thaid/callback`;
}

function appUrl(request, path) {
  const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\/+$/, '');
  return new URL(`${basePath}${path}`, request.url);
}

function normalizePid(value) {
  const digits = String(value || '').replace(/\D/g, '');
  return digits.length === 13 ? digits : '';
}

function normalizeName(value) {
  return String(value || '').trim().replace(/\s+/g, ' ');
}

function pickFullName(source = {}) {
  const directName = normalizeName(source.name || source.full_name || source.fullName);
  if (directName) return directName;

  return normalizeName([
    source.title,
    source.given_name,
    source.middle_name,
    source.family_name,
  ].filter(Boolean).join(' '));
}

function profileFromTokenPayload(payload = {}) {
  let claims = {};
  if (payload.id_token) {
    try {
      claims = decodeJwt(payload.id_token);
    } catch {
      claims = {};
    }
  }

  const merged = { ...claims, ...payload };
  return {
    pid: normalizePid(merged.pid || merged.citizen_id || merged.national_id || merged.sub),
    fullName: pickFullName(merged),
  };
}

async function createUserSession(user) {
  await createSession({
    id: user.id,
    username: user.username,
    full_name: user.full_name,
    role: user.role,
  });
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const errorParam = searchParams.get('error');

  const loginUrl = appUrl(request, '/login');
  const settings = await getLoginMethodSettings();
  if (!settings.thaiDEnabled) {
    loginUrl.searchParams.set('error', 'thaid_disabled');
    return NextResponse.redirect(loginUrl);
  }

  const clientId = process.env.THAID_CLIENT_ID?.trim();
  const clientSecret = process.env.THAID_CLIENT_SECRET?.trim();
  const cookieStore = await cookies();
  const redirectUri = cookieStore.get('thaid_oauth_redirect_uri')?.value || thaiDRedirectUri(request);

  if (!clientId || !clientSecret || !redirectUri) {
    loginUrl.searchParams.set('error', 'thaid_config');
    return NextResponse.redirect(loginUrl);
  }

  if (errorParam) {
    loginUrl.searchParams.set('error', 'thaid_denied');
    return NextResponse.redirect(loginUrl);
  }

  if (!code || !state) {
    loginUrl.searchParams.set('error', 'invalid_request');
    return NextResponse.redirect(loginUrl);
  }

  const storedState = cookieStore.get('thaid_oauth_state')?.value;
  cookieStore.delete('thaid_oauth_state');
  cookieStore.delete('thaid_oauth_redirect_uri');

  if (!storedState || storedState !== state) {
    loginUrl.searchParams.set('error', 'state_mismatch');
    return NextResponse.redirect(loginUrl);
  }

  try {
    const tokenRes = await fetch(THAID_TOKEN_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
      }),
    });

    if (!tokenRes.ok) {
      const detail = await tokenRes.text().catch(() => '');
      console.error('ThaID token exchange failed:', tokenRes.status, detail);
      loginUrl.searchParams.set('error', 'thaid_token_exchange');
      return NextResponse.redirect(loginUrl);
    }

    const tokenPayload = await tokenRes.json();
    const profile = profileFromTokenPayload(tokenPayload);

    if (!profile.pid) {
      loginUrl.searchParams.set('error', 'thaid_profile_fetch');
      return NextResponse.redirect(loginUrl);
    }

    await ensureThaiDColumns();

    const existingByPid = await query(
      `SELECT id, username, full_name, role
       FROM users
       WHERE thaid_pid = ?
       LIMIT 1`,
      [profile.pid],
    );

    if (existingByPid.length > 0) {
      await createUserSession(existingByPid[0]);
      cookieStore.delete('thaid_register_draft');
      return NextResponse.redirect(appUrl(request, existingByPid[0].role === 'admin' ? '/admin/' : '/staff'));
    }

    const fullName = normalizeName(profile.fullName);
    if (fullName) {
      const existingByName = await query(
        `SELECT id, username, full_name, role, thaid_pid
         FROM users
         WHERE full_name = ?`,
        [fullName],
      );

      if (existingByName.length === 1 && !existingByName[0].thaid_pid) {
        await query('UPDATE users SET thaid_pid = ? WHERE id = ?', [profile.pid, existingByName[0].id]);
        await createUserSession(existingByName[0]);
        cookieStore.delete('thaid_register_draft');
        return NextResponse.redirect(appUrl(request, existingByName[0].role === 'admin' ? '/admin/' : '/staff'));
      }

      if (existingByName.length > 1) {
        loginUrl.searchParams.set('error', 'thaid_name_conflict');
        return NextResponse.redirect(loginUrl);
      }
    }

    await ensureRegistrationRequestTable();

    const pending = await query(
      `SELECT id
       FROM staff_registration_requests
       WHERE thaid_pid = ? AND status = 'pending'
       LIMIT 1`,
      [profile.pid],
    );

    cookieStore.set(
      'thaid_register_draft',
      JSON.stringify({
        thaid_pid: profile.pid,
        full_name: fullName,
        has_pending_request: pending.length > 0,
      }),
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 30,
        path: '/',
      },
    );

    const registerUrl = appUrl(request, '/register');
    registerUrl.searchParams.set('source', 'thaid');
    if (pending.length > 0) {
      registerUrl.searchParams.set('status', 'pending');
    }
    return NextResponse.redirect(registerUrl);
  } catch (error) {
    console.error('ThaID callback error:', error);
    loginUrl.searchParams.set('error', 'server_error');
    return NextResponse.redirect(loginUrl);
  }
}
