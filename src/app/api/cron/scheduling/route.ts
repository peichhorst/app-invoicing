import {expireProTrials} from '@/services/trial-expiration';
import {recoverGoogleCalendarSync} from '@/services/google-calendar-sync';
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { isAuthorizedCron, schedulingCronSignature } from '@/lib/cron-authorization';
import { maintainSchedulingReservations, processSchedulingJobs } from '@/services/scheduling-jobs';

export const runtime = 'nodejs';
export const maxDuration = 300;

/** Recover unpaid holds and queued notifications using authenticated scheduler calls. */
export async function GET(request: Request) {
  const signature=schedulingCronSignature(request);
  if (!isAuthorizedCron(request)&&!signature) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if(signature){try{await prisma.rateLimitBucket.create({data:{id:'cron:'+signature,count:1,expiresAt:new Date(Date.now()+5*60000)}});}catch(error){if(error&&typeof error==='object'&&'code' in error&&error.code==='P2002')return NextResponse.json({error:'Duplicate scheduler invocation.'},{status:409});throw error;}}
  const trials = await expireProTrials();
  const calendars = await recoverGoogleCalendarSync();
  const reservations = await maintainSchedulingReservations();
  const jobs = await processSchedulingJobs();
  return NextResponse.json({ trials, calendars, reservations, jobs }, { headers: { 'Cache-Control': 'no-store' } });
}
