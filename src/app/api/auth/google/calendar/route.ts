import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getGoogleAuthUrl } from '@/lib/google-calendar';
import { createCalendarOAuthState, GOOGLE_CALENDAR_STATE_COOKIE, googleCalendarStateCookieOptions } from '@/lib/google-calendar-oauth-state';

/** Start Calendar OAuth for the authenticated session, never a caller-supplied user ID. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized. Please log in first.' }, { status: 401 });
  const { state, cookie } = createCalendarOAuthState(user.id);
  const response = NextResponse.redirect(getGoogleAuthUrl(state));
  response.cookies.set(GOOGLE_CALENDAR_STATE_COOKIE, cookie, googleCalendarStateCookieOptions);
  return response;
}
