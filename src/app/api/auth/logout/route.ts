// src/app/api/auth/logout/route.ts
import { NextResponse } from 'next/server';
import { destroySession, getOriginalSession } from '@/lib/auth';
import { cookies } from 'next/headers';
import { sessionCookieOptions } from '@/lib/auth';

async function handleLogout() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('session_token')?.value;
    const original = await getOriginalSession(cookieStore);
    if (original) await destroySession(original.token);
    if (token) {
      await destroySession(token);
    }
  } catch (error) {
    console.error('Logout error', error);
  }

  const res = new NextResponse(null, { status: 303, headers: { Location: '/' } });
  const baseCookie = sessionCookieOptions();

  // Clear main auth session cookie.
  res.cookies.set('session_token', '', {
    ...baseCookie,
    httpOnly: true,
    maxAge: 0,
    expires: new Date(0),
  });
  // Clear impersonation helper cookies as well.
  res.cookies.set('session_token_backup', '', {
    ...baseCookie,
    httpOnly: true,
    maxAge: 0,
    expires: new Date(0),
  });
  res.cookies.set('impersonating_session', '', {
    ...baseCookie,
    httpOnly: true,
    maxAge: 0,
    expires: new Date(0),
  });
  return res;
}

export async function POST() {
  return handleLogout();
}

export async function GET() {
  return handleLogout();
}
