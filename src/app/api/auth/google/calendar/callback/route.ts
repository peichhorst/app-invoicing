import { getCurrentUser } from '@/lib/auth';
import { GOOGLE_CALENDAR_STATE_COOKIE, googleCalendarStateCookieOptions, validateCalendarOAuthState } from '@/lib/google-calendar-oauth-state';
import { NextRequest, NextResponse } from 'next/server';
import { exchangeCodeForTokens, saveGoogleTokens, setupGoogleCalendarWatch } from '@/lib/google-calendar';

/**
 * Handle Google Calendar OAuth callback
 * GET /api/auth/google/calendar/callback
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const user = await getCurrentUser();
    if (!user || !validateCalendarOAuthState(state, request.cookies.get(GOOGLE_CALENDAR_STATE_COOKIE)?.value, user.id)) return NextResponse.json({ error: 'Invalid or expired Google Calendar connection. Please connect again.' }, { status: 400 });
    const error = searchParams.get('error');

    // Handle user denying access
    if (error === 'access_denied') {
      const dashboardUrl = new URL('/dashboard/settings', request.url);
      dashboardUrl.searchParams.set('tab', 'integrations');
      dashboardUrl.searchParams.set('error', 'Google Calendar connection cancelled');
      const response = NextResponse.redirect(dashboardUrl);
    response.cookies.set(GOOGLE_CALENDAR_STATE_COOKIE, '', { ...googleCalendarStateCookieOptions, maxAge: 0 });
      return response;
    }

    if (!code || !state) {
      return NextResponse.json(
        { error: 'Missing authorization code or state' },
        { status: 400 }
      );
    }

    const userId = user.id;

    // Exchange authorization code for tokens
    const tokens = await exchangeCodeForTokens(code);

    // Save tokens to database
    await saveGoogleTokens(
      userId,
      tokens.access_token,
      tokens.refresh_token,
      tokens.expires_in,
      tokens.email
    );

    // Set up watch channel for push notifications
    try {
      await setupGoogleCalendarWatch(userId);
      console.log('✅ Google Calendar watch setup for user:', userId);
    } catch (watchError) {
      console.error('Failed to setup watch, but continuing:', watchError);
      // Don't fail the connection if watch setup fails
    }

    // Redirect back to settings page with success message
    const dashboardUrl = new URL('/dashboard/settings', request.url);
    dashboardUrl.searchParams.set('tab', 'integrations');
    dashboardUrl.searchParams.set('success', 'Google Calendar connected successfully!');
    const response = NextResponse.redirect(dashboardUrl);
    response.cookies.set(GOOGLE_CALENDAR_STATE_COOKIE, '', { ...googleCalendarStateCookieOptions, maxAge: 0 });
    return response;
  } catch (error) {
    console.error('Error handling Google Calendar callback:', error);
    
    const dashboardUrl = new URL('/dashboard/settings', request.url);
    dashboardUrl.searchParams.set('tab', 'integrations');
    dashboardUrl.searchParams.set('error', 'Failed to connect Google Calendar');
    const response = NextResponse.redirect(dashboardUrl);
    response.cookies.set(GOOGLE_CALENDAR_STATE_COOKIE, '', { ...googleCalendarStateCookieOptions, maxAge: 0 });
    return response;
  }
}
