import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

import { getLoginMethodSettings } from '@/app/lib/app-settings';

function getRequestOrigin(request) {
  const forwardedHost = request.headers.get('x-forwarded-host');
  const forwardedProto = request.headers.get('x-forwarded-proto');
  const host = forwardedHost || request.headers.get('host');
  const requestUrl = new URL(request.url);
  if (host) return `${forwardedProto || requestUrl.protocol.replace(':', '')}://${host}`;
  return requestUrl.origin;
}

function lineRedirectUri(request) {
  const configured = process.env.LINE_REDIRECT_URI?.trim();
  if (configured && configured.toLowerCase() !== 'auto') return configured;

  const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\/+$/, '');
  return `${getRequestOrigin(request)}${basePath}/api/auth/line/callback`;
}

function appUrl(request, path) {
  const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\/+$/, '');
  return new URL(`${basePath}${path}`, request.url);
}

export async function GET(request) {
  const settings = await getLoginMethodSettings();
  if (!settings.lineEnabled) {
    return NextResponse.redirect(appUrl(request, '/login?error=line_disabled'));
  }

  const lineClientId = process.env.LINE_CLIENT_ID?.trim();
  const redirectUri = lineRedirectUri(request);
  if (!lineClientId || !redirectUri) {
    return NextResponse.redirect(appUrl(request, '/login?error=line_config'));
  }
  const state = crypto.randomUUID();

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: lineClientId,
    redirect_uri: redirectUri,
    state,
    scope: 'profile openid',
  });

  const cookieStore = await cookies();
  cookieStore.set('line_oauth_state', state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 10, // 10 minutes
    path: '/',
  });
  cookieStore.set('line_oauth_redirect_uri', redirectUri, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 10,
    path: '/',
  });

  return NextResponse.redirect(
    `https://access.line.me/oauth2/v2.1/authorize?${params}`
  );
}
