import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

import { getLoginMethodSettings } from '@/app/lib/app-settings';

const THAID_AUTH_URL = process.env.THAID_AUTH_URL?.trim()
  || 'https://imauth.bora.dopa.go.th/api/v2/oauth2/auth/';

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

export async function GET(request) {
  const settings = await getLoginMethodSettings();
  if (!settings.thaiDEnabled) {
    return NextResponse.redirect(appUrl(request, '/login?error=thaid_disabled'));
  }

  const clientId = process.env.THAID_CLIENT_ID?.trim();
  const redirectUri = thaiDRedirectUri(request);
  const scope = process.env.THAID_SCOPE?.trim() || 'pid name';

  if (!clientId || !redirectUri) {
    return NextResponse.redirect(appUrl(request, '/login?error=thaid_config'));
  }

  const state = crypto.randomUUID();
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirectUri,
    scope,
    state,
  });

  const cookieStore = await cookies();
  cookieStore.set('thaid_oauth_state', state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 10,
    path: '/',
  });
  cookieStore.set('thaid_oauth_redirect_uri', redirectUri, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 10,
    path: '/',
  });

  return NextResponse.redirect(`${THAID_AUTH_URL}?${params}`);
}
