import { randomBytes, timingSafeEqual } from 'node:crypto';
export const GOOGLE_CALENDAR_STATE_COOKIE = 'clientwave-google-calendar-state';
export const googleCalendarStateCookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/api/auth/google/calendar', maxAge: 600 };
/** Bind a high-entropy OAuth nonce to the initiating signed-in user for ten minutes. */
export function createCalendarOAuthState(userId: string) {
  const state = randomBytes(32).toString('hex');
  return { state, cookie: JSON.stringify({ state, userId, expiresAt: Date.now() + 600000 }) };
}
/** Reject forged, expired, or cross-account OAuth responses before exchanging credentials. */
export function validateCalendarOAuthState(state: string | null, cookie: string | undefined, userId: string): boolean {
  if (!state || !cookie) return false;
  try {
    const stored = JSON.parse(cookie);
    if (stored.userId !== userId || typeof stored.state !== 'string' || typeof stored.expiresAt !== 'number' || stored.expiresAt <= Date.now()) return false;
    const expected = Buffer.from(stored.state);
    const received = Buffer.from(state);
    return expected.length === received.length && timingSafeEqual(expected, received);
  } catch { return false; }
}
