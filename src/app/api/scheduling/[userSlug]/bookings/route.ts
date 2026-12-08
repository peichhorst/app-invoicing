import {getGoogleCalendarBusyTimes} from '@/lib/google-calendar';
import { hostReservationWhere } from '@/lib/booking-reservation-scope';
import { BookingConflictError, withHostBookingLocks } from '@/services/booking-reservations';
import { bookingRequestSchema } from '@/lib/scheduling-validation';
import { NextRequest, NextResponse, after } from 'next/server';
import prisma from '@/lib/prisma';
import {SchedulingError} from '@/services/scheduling-access';
import {legacySlotConfiguration} from '@/services/legacy-booking-availability';
import {enforceSchedulingRateLimit} from '@/services/scheduling-rate-limit';
import {queueBookingNotifications} from '@/services/booking-notification-queue';
import {processSchedulingJobs} from '@/services/scheduling-jobs';
import {schedulingManagementToken,schedulingTokenDigest} from '@/lib/scheduling-management-token';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

const normalizeSlug = (slug: string) => slug.trim().toLowerCase();
const slugToName = (slug: string) => slug.replace(/[-_]+/g, ' ').trim();
const isUnknownSlugArgumentError = (error: unknown) => {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return message.includes('Unknown argument `slug`');
};




const findUser = async (slug: string) => {
  const normalized = normalizeSlug(slug);
  const buildBaseWhere = (includeSlug: boolean) => {
    const or: any[] = [
      { id: normalized },
      { email: { equals: normalized, mode: 'insensitive' as const } },
      { name: { equals: slugToName(normalized), mode: 'insensitive' as const } },
    ];
    if (includeSlug) {
      or.splice(1, 0, { slug: { equals: normalized, mode: 'insensitive' as const } });
    }
    return { OR: or };
  };
  const include = {
    company: { select: { name: true } },
  };

  const queryUser = async (includeSlug: boolean) => {
    const baseWhere = buildBaseWhere(includeSlug);
    return (
      (await prisma.user.findFirst({
        where: {
          ...baseWhere,
          availabilities: { some: { isActive: true } },
        },
        include,
      })) ??
      (await prisma.user.findFirst({
        where: baseWhere,
        include,
      }))
    );
  };

  try {
    return await queryUser(true);
  } catch (error) {
    if (!isUnknownSlugArgumentError(error)) throw error;
    console.warn('bookings: user.slug is unavailable in current Prisma schema; retrying without slug lookup.');
    return queryUser(false);
  }
};

const jsonWithCors = (body: unknown, status?: number) =>
  NextResponse.json(body, { status, headers: corsHeaders });

export async function POST(request: NextRequest) {
  const pathSegments = request.nextUrl.pathname.split('/');
  const userSlug = pathSegments[3];
  if (!userSlug) {
    return jsonWithCors({ error: 'Missing user slug' }, 400);
  }

  const user = await findUser(userSlug);
  if (!user) {
    return jsonWithCors({ error: 'User not found' }, 404);
  }

  try{await enforceSchedulingRateLimit(request,'legacy-booking:'+user.id);}catch(error){return jsonWithCors({error:error instanceof SchedulingError?error.message:'Booking is temporarily unavailable.'},error instanceof SchedulingError?error.status:503);}

  let payload: {
    clientName?: string;
    clientEmail?: string;
    startTime?: string;
    endTime?: string;
    notes?: string;
    clientPhone?: string;
    source?: string;
  };

  try {
    const parsed = bookingRequestSchema.safeParse(await request.json());
    if (!parsed.success) return jsonWithCors({ error: parsed.error.issues[0]?.message ?? 'Invalid booking payload' }, 400);
    payload = parsed.data;
  } catch {
    return jsonWithCors({ error: 'Invalid booking payload' }, 400);
  }

  const { clientName, clientEmail, startTime, endTime, notes, clientPhone, source } = payload;
  if (!clientName || !clientEmail || !startTime || !endTime) {
    return jsonWithCors({ error: 'Missing required booking fields' }, 400);
  }

  const startDate = new Date(startTime);
  const endDate = new Date(endTime);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || startDate >= endDate) {
    return jsonWithCors({ error: 'Invalid start/end time' }, 400);
  }

  const hostTimeZone = user.timezone ?? 'America/Los_Angeles';


  let availability;
  try {availability=await legacySlotConfiguration(prisma,user.id,hostTimeZone,startDate,endDate);}
  catch(error){return jsonWithCors({error:error instanceof Error?error.message:'Invalid appointment time.'},400);}
  const padding = availability.buffer * 60000;
  const protectedStart = new Date(startDate.getTime() - padding);
  const protectedEnd = new Date(endDate.getTime() + padding);
  if (user.googleCalendarConnected) {
    try {
      const busy = await getGoogleCalendarBusyTimes(user.id, protectedStart, protectedEnd, { strict: true });
      if (busy.some(period => protectedStart < period.end && protectedEnd > period.start)) return jsonWithCors({ error: 'Requested slot conflicts with the host calendar.' }, 409);
    } catch {
      return jsonWithCors({ error: 'Calendar availability could not be verified. Please try again shortly.' }, 503);
    }
  }

  const normalizedPhone = clientPhone?.trim() || null;

  let reservation;
  try {
    reservation = await withHostBookingLocks([user.id,`customer:${user.companyId}:${clientEmail.toLowerCase()}`], async tx => {
      const currentAvailability=await legacySlotConfiguration(tx,user.id,hostTimeZone,startDate,endDate);
      if(JSON.stringify(currentAvailability)!==JSON.stringify(availability))throw new BookingConflictError('Availability changed. Please refresh and choose a time again.');
      const conflict = await tx.booking.findFirst({ where: {
        ...hostReservationWhere([user.id]),
        startTime: { lt: protectedEnd }, endTime: { gt: protectedStart },
      } });
      if (conflict) throw new BookingConflictError('Requested slot already booked');
  let clientId: string | null = null;
  if (clientEmail && user.companyId) {
    const companyId = user.companyId;
    const existingClient = await tx.client.findFirst({
      where: {
        companyId,
        email: { equals: clientEmail.trim(), mode: 'insensitive' },
      },
    });
    if (existingClient) {
      clientId = existingClient.id;
      if (normalizedPhone && normalizedPhone !== existingClient.phone) {
        await tx.client.update({
          where: { id: existingClient.id },
          data: { phone: normalizedPhone },
        });
      }
    } else {
      // Create a Lead instead of a Client if not found
      const resolvedSource = source?.trim() || 'Booking Form';
      const existingLead=await tx.lead.findFirst({where:{companyId,email:{equals:clientEmail.trim(),mode:'insensitive'}}});
      if(!existingLead)await tx.lead.create({
        data: {
          companyId,
          assignedToId: user.id,
          email: clientEmail.trim(),
          name: clientName.trim(),
          companyName: clientName.trim(),
          phone: normalizedPhone,
          source: resolvedSource,
          status: 'new',
          notes: notes?.trim() || null,
        },
      });
      // Optionally: clientId = null; (no client yet)
    }
  }

  const booking = await tx.booking.create({
    data: {
      userId: user.id,
      clientName: clientName.trim(),
      clientEmail: clientEmail.trim(),
      clientPhone: normalizedPhone,
      startTime: startDate,
      endTime: endDate,
      notes: notes?.trim() || null,
      status: 'CONFIRMED',
      bufferMinutes: availability.buffer,
      manageTokenExpiresAt: new Date(endDate.getTime()+30*86400000),
      participants:{create:{userId:user.id}},
    },
    include:{user:{select:{timezone:true}}},
  });
  await tx.booking.update({where:{id:booking.id},data:{manageTokenHash:schedulingTokenDigest(schedulingManagementToken(booking))}});
  await queueBookingNotifications(tx,booking,'CONFIRMATION');

      return { booking, clientId };
    });
  } catch (error) {
    if (error instanceof BookingConflictError) return jsonWithCors({ error: error.message }, 409);
    console.error('Booking reservation failed', error);
    return jsonWithCors({ error: 'Unable to reserve the appointment. Please try again.' }, 500);
  }
  const { booking, clientId } = reservation;

  after(()=>processSchedulingJobs(booking.id));

  const response = NextResponse.json(
    {
      success: true,
      bookingId: booking.id,
      manageUrl: `/schedule/manage/${schedulingManagementToken(booking)}`,
      clientId,
      clientPhone: normalizedPhone,
    },
    { headers: corsHeaders },
  );
  return response;
}
