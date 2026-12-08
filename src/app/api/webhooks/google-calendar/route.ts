import {syncGoogleCalendarUser} from '@/services/google-calendar-sync';
import {processSchedulingJobs} from '@/services/scheduling-jobs';
import {after} from 'next/server';
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { isAuthorizedGoogleWatch } from '@/lib/google-watch-authorization';

/** Authenticate and durably request synchronization; notification bodies contain no events. */
export async function POST(request: NextRequest) {
  const channelId = request.headers.get('x-goog-channel-id');
  const resourceId = request.headers.get('x-goog-resource-id');
  if (!channelId || !resourceId) return NextResponse.json({ error: 'Invalid webhook' }, { status: 400 });
  const watch = await prisma.user.findFirst({
    where: { googleWatchChannelId: channelId, googleWatchResourceId: resourceId, googleCalendarConnected: true },
    select: { id: true, googleWatchChannelId: true, googleWatchResourceId: true, googleWatchToken: true, googleWatchExpiration: true },
  });
  if (!watch || !isAuthorizedGoogleWatch(request.headers, watch)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const state = request.headers.get('x-goog-resource-state');
  if (!['sync', 'exists', 'not_exists'].includes(state ?? '')) return NextResponse.json({ error: 'Invalid resource state' }, { status: 400 });
  await prisma.user.updateMany({
    where: { id: watch.id, googleWatchChannelId: channelId, googleWatchToken: watch.googleWatchToken },
    data: { googleSyncRequestedAt: new Date() },
  });
  after(async()=>{try{await syncGoogleCalendarUser(watch.id);await processSchedulingJobs();}catch{console.error('Google Calendar synchronization will retry from the scheduler.');}});
  return NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } });
}

/** Health response deliberately excludes verification values and credentials. */
export async function GET() {
  return NextResponse.json({ status: 'ok' });
}
