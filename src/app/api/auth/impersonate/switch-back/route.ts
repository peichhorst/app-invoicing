import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { BACKUP_COOKIE, LEGACY_IMPERSONATING_COOKIE, SESSION_COOKIE, destroySession, getOriginalSession, sessionCookieOptions } from '@/lib/auth';

export async function POST() {
  const store = await cookies();
  const original = await getOriginalSession(store);
  if (!original) return NextResponse.json({ error: 'Your original session is unavailable. Please sign in again.' }, { status: 401 });

  await destroySession(store.get(SESSION_COOKIE)?.value);
  const res = NextResponse.json({ success: true });
  const options = sessionCookieOptions();
  res.cookies.set(SESSION_COOKIE, original.token, options);
  for (const name of [BACKUP_COOKIE, LEGACY_IMPERSONATING_COOKIE]) {
    res.cookies.set(name, '', { ...options, maxAge: 0, expires: new Date(0) });
  }
  return res;
}
