import {hostReservationWhere} from '@/lib/booking-reservation-scope';
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getGoogleCalendarBusyTimes } from '@/lib/google-calendar';
import { fromZonedTime } from 'date-fns-tz';

export const dynamic = 'force-dynamic';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Vary': 'Origin',
};

const normalizeSlug = (slug: string): string => slug.trim().toLowerCase();
const slugToName = (slug: string): string =>
  slug.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
const isUnknownSlugArgumentError = (error: unknown) => {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return message.includes('Unknown argument `slug`');
};

// Handle preflight
export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

// GET handler — no RouteHandlerContext needed
export async function GET(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const segments = pathname.split('/');
  const userSlug = segments[segments.length - 2]?.trim(); // [userSlug] is second-last

  if (!userSlug) {
    return NextResponse.json({ error: 'Missing user slug' }, { status: 400, headers: corsHeaders });
  }

  const normalizedSlug = normalizeSlug(userSlug);
  const nameCandidate = slugToName(normalizedSlug);

  const buildBaseWhere = (includeSlug: boolean) => {
    const or: any[] = [
      { id: normalizedSlug },
      { email: { equals: normalizedSlug, mode: 'insensitive' as const } },
      { name: { equals: nameCandidate, mode: 'insensitive' as const } },
    ];
    if (includeSlug) {
      or.splice(1, 0, { slug: { equals: normalizedSlug, mode: 'insensitive' as const } });
    }
    return { OR: or };
  };

  const selectUser = {
    id: true,
    timezone: true,
    googleCalendarConnected: true,
    enablePhone: true,
    enableVideo: true,
    enableInPerson: true,
    company: {
      select: {
        primaryColor: true,
      },
    },
  };

  const queryUser = async (includeSlug: boolean) => {
    const baseWhere = buildBaseWhere(includeSlug);
    // Prefer a matching user with active availability to avoid collisions.
    return (
      (await prisma.user.findFirst({
        where: {
          ...baseWhere,
          availabilities: { some: { isActive: true } },
        },
        select: selectUser,
      })) ??
      (await prisma.user.findFirst({
        where: baseWhere,
        select: selectUser,
      }))
    );
  };

  let user;
  try {
    user = await queryUser(true);
  } catch (error) {
    if (!isUnknownSlugArgumentError(error)) throw error;
    console.warn('availability: user.slug is unavailable in current Prisma schema; retrying without slug lookup.');
    user = await queryUser(false);
  }

  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404, headers: corsHeaders });
  }

  const hostTimezone = user.timezone ?? 'America/Los_Angeles';

  const availability = await prisma.availability.findMany({
    where: { userId: user.id, isActive: true },
    orderBy: { dayOfWeek: 'asc' },
    select: {
      dayOfWeek: true,
      startTime: true,
      endTime: true,
      duration: true,
      buffer: true,
    },
  });

  const now = new Date();
  const future = new Date(now);
  future.setDate(future.getDate() + 181);

  const bookings = await prisma.booking.findMany({
    where: {
      ...hostReservationWhere([user.id]),
      startTime: { lt: future }, endTime:{gt:new Date(now.getTime()-480*60000)},
    },
    select: { startTime: true, endTime: true, bufferMinutes:true },
  });


  // Fetch Google Calendar busy times if connected
  // Note: Google Calendar FreeBusy API has a max 3-month window
  let googleBusyTimes: Array<{ start: Date; end: Date }> = [];
  try {
    if(user.googleCalendarConnected){
      const chunks=Array.from({length:3},(_,index)=>({start:new Date(now.getTime()+index*60*86400000),end:new Date(now.getTime()+(index+1)*60*86400000)}));
      googleBusyTimes=(await Promise.all(chunks.map(chunk=>getGoogleCalendarBusyTimes(user.id,chunk.start,chunk.end,{strict:true})))).flat();
    }
  } catch (error) {
    console.error('Error fetching Google Calendar busy times:', error);
    if (user.googleCalendarConnected) return NextResponse.json({ error: 'Calendar availability could not be verified. Please try again shortly.' }, { status: 503, headers: corsHeaders });
  }

  // Helper to parse time string like "09:00" to minutes
  const parseTime = (timeStr: string): number => {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return hours * 60 + minutes;
  };

  // Helper to format minutes back to HH:MM
  const formatTime = (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  };


  // Generate all possible slots from availability in host timezone, converted to UTC Date instants.
  const generateSlots = (dayConfig: typeof availability[0], dateKey: string) => {
    const slots: Array<{ start: Date; end: Date; startTime24: string; date: string }> = [];
    const startMin = parseTime(dayConfig.startTime);
    const endMin = parseTime(dayConfig.endTime);
    const duration = Number.isFinite(dayConfig.duration) && dayConfig.duration > 0 ? dayConfig.duration : 30;
    const buffer = Number.isFinite(dayConfig.buffer) && dayConfig.buffer >= 0 ? dayConfig.buffer : 0;
    
    let cursor = startMin;
    while (cursor + duration <= endMin) {
      const startTime24 = formatTime(cursor);
      const endTime24 = formatTime(cursor + duration);
      const slotStart = fromZonedTime(`${dateKey} ${startTime24}`, hostTimezone);
      const slotEnd = fromZonedTime(`${dateKey} ${endTime24}`, hostTimezone);
      
      slots.push({
        start: slotStart,
        end: slotEnd,
        startTime24,
        date: dateKey,
      });
      
      // Classic buffer mode: next slot starts after duration + buffer.
      cursor += duration + buffer;
    }
    return slots;
  };

  // Check if a busy period overlaps with a slot.
  const hasOverlap = (slotStart: Date, slotEnd: Date, busyPeriods: Array<{ start: Date; end: Date }>): boolean => {
    return busyPeriods.some(busy => {
      return slotStart < busy.end && slotEnd > busy.start;
    });
  };

  const exceptions=await prisma.availabilityException.findMany({where:{userId:user.id}});
  const googleBlockedSlots: Array<{ date: string; startTime: string }> = [];
  const hostDateFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: hostTimezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const hostWeekdayFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: hostTimezone,
    weekday: 'short',
  });
  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  
  // For each day in the next ~6 months (matches booking UI horizon).
  for (let offset = 0; offset < 180; offset++) {
    const checkDate = new Date(now);
    checkDate.setDate(now.getDate() + offset);
    const dateKey = hostDateFormatter.format(checkDate);
    const dayOfWeek = weekdayMap[hostWeekdayFormatter.format(checkDate)] ?? checkDate.getDay();
    const dayConfig = availability.find((a: typeof availability[0]) => a.dayOfWeek === dayOfWeek);
    
    if (!dayConfig) continue;
    
    // Generate all slots for this day
    const daySlots = generateSlots(dayConfig, dateKey);
    
    // Check each slot against Google busy times.
    daySlots.forEach(slot => {
      const exception=exceptions.find(entry=>entry.date===dateKey);
      const padding=Math.max(0,Math.min(480,dayConfig.buffer))*60000;
      const invalidException=exception&&(exception.closed||!Array.isArray(exception.windows)||!(exception.windows as Array<{startTime:string;endTime:string}>).some(window=>window.startTime<=slot.startTime24&&window.endTime>=formatTime(parseTime(slot.startTime24)+dayConfig.duration)));
      const appConflict=bookings.some(booking=>{const buffer=Math.max(padding,booking.bufferMinutes*60000);return slot.start.getTime()<booking.endTime.getTime()+buffer&&slot.end.getTime()>booking.startTime.getTime()-buffer;});
      if (slot.start<=now || invalidException || appConflict || hasOverlap(new Date(slot.start.getTime()-padding), new Date(slot.end.getTime()+padding), googleBusyTimes)) {
        googleBlockedSlots.push({
          date: slot.date,
          startTime: slot.startTime24,
        });
      }
    });
  }

  // Combine app bookings and Google Calendar blocked slots.
  const allBusySlots = [
    ...googleBlockedSlots.map((slot) => ({ ...slot, source: 'google' })),
  ];

  const bookedSlots = allBusySlots
    .map((slot) => ({
      date: slot.date, // already YYYY-MM-DD in host TZ
      startTime: slot.startTime, // already HH:mm in host TZ
      localTime: new Date(`2000-01-01T${slot.startTime}:00`).toLocaleTimeString('en-US', {
        timeZone: hostTimezone,
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }),
    }))
    .sort((a: { date: string; startTime: string; localTime: string }, b: { date: string; startTime: string; localTime: string }) => {
      if (a.date !== b.date) {
        return a.date.localeCompare(b.date);
      }
      if (a.startTime !== b.startTime) {
        return a.startTime.localeCompare(b.startTime);
      }
      return 0;
    });

  const meetingDuration =
    availability.find((entry: { duration: number }) => Number.isFinite(entry.duration) && entry.duration > 0)
      ?.duration ?? 30;
  const meetingTypes = [
    ...(user.enablePhone ? ['phone'] : []),
    ...(user.enableVideo ? ['video'] : []),
    ...(user.enableInPerson ? ['inperson'] : []),
  ];
  return NextResponse.json(
    {
      availability,
      bookedSlots,
      hostTimezone,
      meetingDuration,
      meetingTypes: meetingTypes.length > 0 ? meetingTypes : ['phone'],
      primaryColor: user.company?.primaryColor ?? null,
    },
    { headers: corsHeaders },
  );
}
