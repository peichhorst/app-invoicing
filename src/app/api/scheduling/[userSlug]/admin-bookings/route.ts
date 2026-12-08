import {after} from 'next/server';
import {bookingInclude} from '@/services/team-booking';
import {changeAppointment} from '@/services/appointment-management';
import {processSchedulingJobs} from '@/services/scheduling-jobs';
import {SchedulingError} from '@/services/scheduling-access';
import { hostReservationWhere } from '@/lib/booking-reservation-scope';
import { escapeHtml } from '@/lib/escape-html';
import { hostBookingWeekday, validateBookingWindow } from '@/lib/scheduling-validation';
import { BookingConflictError, withHostBookingLocks } from '@/services/booking-reservations';
import { canManageHostBookings } from '@/lib/scheduling-permissions';
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { sendEmailForUser, resolveFromDisplayName } from '@/lib/email';
import {
  createGoogleCalendarEvent,
  getGoogleCalendarBusyTimes,
  deleteGoogleCalendarEventsByBookingId,
  deleteGoogleCalendarEventsByMatch,
} from '@/lib/google-calendar';

const normalizeSlug = (slug: string) => slug.trim().toLowerCase();
const slugToName = (slug: string) => slug.replace(/[-_]+/g, " ").trim();
const isMissingColumnError = (error: unknown) => {
  if (!error || typeof error !== 'object') return false;
  return (error as { code?: unknown }).code === 'P2022';
};
const isUnknownSlugArgumentError = (error: unknown) => {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return message.includes('Unknown argument `slug`');
};

const findUser = async (slug: string) => {
  const normalized = normalizeSlug(slug);
  const buildBaseWhere = (includeSlug: boolean) => {
    const or: any[] = [
      { id: normalized },
      { email: { equals: normalized, mode: "insensitive" as const } },
      { name: { equals: slugToName(normalized), mode: "insensitive" as const } },
    ];
    if (includeSlug) {
      or.splice(1, 0, { slug: { equals: normalized, mode: "insensitive" as const } });
    }
    return { OR: or };
  };

  const queryUser = async (includeSlug: boolean) => {
    const baseWhere = buildBaseWhere(includeSlug);
    let availabilityPreferred: Awaited<ReturnType<typeof prisma.user.findFirst>> | null = null;
    try {
      availabilityPreferred = await prisma.user.findFirst({
        where: {
          ...baseWhere,
          availabilities: { some: { isActive: true } },
        },
      });
    } catch (error) {
      if (!isMissingColumnError(error)) {
        throw error;
      }
      console.warn('admin-bookings: availability relation unavailable, falling back to base user lookup.');
    }

    if (availabilityPreferred) return availabilityPreferred;

    return prisma.user.findFirst({
      where: baseWhere,
    });
  };

  try {
    return await queryUser(true);
  } catch (error) {
    if (!isUnknownSlugArgumentError(error)) {
      throw error;
    }
    console.warn('admin-bookings: user.slug is unavailable in current Prisma schema; retrying without slug lookup.');
    return queryUser(false);
  }
};

const CANCELLED_STATUSES = ['CANCELLED', 'CANCELED', 'cancelled', 'canceled'] as const;




export async function GET(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { pathname } = request.nextUrl;
    const segments = pathname.split("/").filter(Boolean);
    const slug = segments[segments.length - 2];
    if (!slug) {
      return NextResponse.json({ error: "Missing user slug" }, { status: 400 });
    }

    const user = await findUser(slug);
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (!canManageHostBookings(currentUser, user)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const bookings = await prisma.booking.findMany({
      where: { userId: user.id },
      orderBy: { startTime: "desc" },
      select: {
        id: true,
        startTime: true,
        endTime: true,
        clientName: true,
        clientEmail: true,
        clientPhone: true,
        notes: true,
        status: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ bookings });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to load bookings';
    console.error('admin-bookings GET failed:', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { pathname, searchParams } = request.nextUrl;
  const segments = pathname.split('/').filter(Boolean);
  const slug = segments[segments.length - 2];
  const bookingId = searchParams.get('bookingId')?.trim();
  const hardDelete = searchParams.get('hard') === 'true' || searchParams.get('mode') === 'delete';

  if (!slug) {
    return NextResponse.json({ error: 'Missing user slug' }, { status: 400 });
  }
  if (!bookingId) {
    return NextResponse.json({ error: 'Missing bookingId' }, { status: 400 });
  }

  const user = await findUser(slug);
  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  if (!canManageHostBookings(currentUser, user)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const booking = await prisma.booking.findFirst({
    where: {
      id: bookingId,
      userId: user.id,
    },
    select: {
      id: true,
      status: true,
      startTime: true,
      endTime: true,
      clientName: true,
      clientEmail: true,
      clientPhone: true,
      notes: true,
      eventTypeId:true,manageTokenHash:true,
    },
  });

  if (!booking) {
    return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
  }

  if(booking.eventTypeId&&hardDelete)return NextResponse.json({error:'Cancel this team appointment to preserve its payment and reporting history.'},{status:409});
  if(!hardDelete&&(booking.eventTypeId||booking.manageTokenHash)){
    try{const full=await prisma.booking.findUniqueOrThrow({where:{id:booking.id},include:bookingInclude});const result=await changeAppointment(full,{action:'CANCEL',version:full.updatedAt.toISOString()});after(()=>processSchedulingJobs(booking.id));return NextResponse.json({booking:{id:result.bookingId,status:result.status}});}catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Unable to cancel appointment.'},{status:error instanceof SchedulingError?error.status:503});}
  }
  if (!hardDelete && (booking.status === 'CANCELLED' || booking.status === 'CANCELED')) {
    return NextResponse.json({ booking });
  }

  if (hardDelete) {
    try {
      let deletedEvents = await deleteGoogleCalendarEventsByBookingId(user.id, booking.id, 'all');
      if (deletedEvents === 0) {
        deletedEvents = await deleteGoogleCalendarEventsByMatch(
          user.id,
          {
            start: new Date(booking.startTime),
            end: new Date(booking.endTime),
            clientEmail: booking.clientEmail,
            clientName: booking.clientName,
          },
          'all',
        );
      }
      await prisma.booking.delete({ where: { id: booking.id } });
      return NextResponse.json({ deleted: true, bookingId: booking.id, deletedGoogleEvents: deletedEvents });
    } catch (error) {
      console.error('Hard delete failed for booking:', error);
      return NextResponse.json(
        { error: 'Failed to fully delete booking and linked calendar events.' },
        { status: 500 },
      );
    }
  }

  const updated = await prisma.booking.update({
    where: { id: booking.id },
    data: { status: 'CANCELLED' },
    select: {
      id: true,
      status: true,
    },
  });

  const timeZone = user.timezone || 'America/Los_Angeles';
  const startDate = new Date(booking.startTime);
  const endDate = new Date(booking.endTime);
  const formattedStart = startDate.toLocaleString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone,
  });
  const formattedEnd = endDate.toLocaleString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone,
  });
  const formattedDate = startDate.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone,
  });

  // Best-effort Google cancellation and attendee updates.
  try {
    let deletedEvents = await deleteGoogleCalendarEventsByBookingId(user.id, booking.id, 'all');
    if (deletedEvents === 0) {
      deletedEvents = await deleteGoogleCalendarEventsByMatch(
        user.id,
        {
          start: startDate,
          end: endDate,
          clientEmail: booking.clientEmail,
          clientName: booking.clientName,
        },
        'all',
      );
    }
    if (deletedEvents > 0) {
      console.log('Google calendar events deleted for cancellation', {
        bookingId: booking.id,
        deletedEvents,
      });
    }
  } catch (error) {
    console.error('Failed to delete Google Calendar event(s) during cancellation:', error);
  }

  const companyName = user.companyName || 'ClientWave';
  const fromAddress = resolveFromDisplayName(companyName, 'booking');

  // Notify client about cancellation.
  if (booking.clientEmail) {
    try {
      await sendEmailForUser(user.id, {
        from: fromAddress,
        to: [booking.clientEmail.trim()],
        subject: `Booking canceled with ${companyName}`,
        html: `
          <div style="font-family:system-ui,sans-serif; max-width:640px; margin:0 auto; padding:24px;">
            <h1 style="margin-bottom:12px; color:#111;">Booking canceled</h1>
            <p style="margin-bottom:6px;">Hi ${escapeHtml(booking.clientName.split(' ')[0] || booking.clientName)},</p>
            <p style="margin-bottom:12px;">Your session on ${escapeHtml(formattedDate)} from ${escapeHtml(formattedStart)} - ${escapeHtml(formattedEnd)} (${escapeHtml(timeZone)}) has been canceled.</p>
            <p style="margin:0;">If you'd like to reschedule, please book a new time from the scheduling link.</p>
          </div>
        `,
      });
    } catch (error) {
      console.error('Failed to send booking cancellation email to client:', error);
    }
  }

  // Notify booking owner.
  if (user.email) {
    try {
      await sendEmailForUser(user.id, {
        from: fromAddress,
        to: [user.email],
        subject: `Booking canceled: ${booking.clientName}`,
        html: `
          <div style="font-family:system-ui,sans-serif; max-width:640px; margin:0 auto; padding:24px;">
            <h1 style="margin-bottom:12px; color:#111;">Booking canceled</h1>
            <p style="margin-bottom:4px;">Client: ${escapeHtml(booking.clientName)}</p>
            <p style="margin-bottom:4px;">Email: ${escapeHtml(booking.clientEmail)}</p>
            <p style="margin-bottom:4px;">Phone: ${escapeHtml(booking.clientPhone || '-')}</p>
            <p style="margin-bottom:12px;">When: ${escapeHtml(formattedDate)} from ${escapeHtml(formattedStart)} - ${escapeHtml(formattedEnd)} (${escapeHtml(timeZone)})</p>
            <p style="margin:0;">Notes: ${escapeHtml(booking.notes || 'None')}</p>
          </div>
        `,
      });
    } catch (error) {
      console.error('Failed to send booking cancellation email to owner:', error);
    }
  }

  return NextResponse.json({ booking: updated });
}

export async function PATCH(request: NextRequest) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { pathname } = request.nextUrl;
  const segments = pathname.split('/').filter(Boolean);
  const slug = segments[segments.length - 2];
  if (!slug) {
    return NextResponse.json({ error: 'Missing user slug' }, { status: 400 });
  }

  const user = await findUser(slug);
  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  if (!canManageHostBookings(currentUser, user)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let payload: { bookingId?: string; startTime?: string; endTime?: string };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }

  const bookingId = payload.bookingId?.trim();
  const startTime = payload.startTime?.trim();
  const endTime = payload.endTime?.trim();
  if (!bookingId || !startTime || !endTime) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  const newStart = new Date(startTime);
  const newEnd = new Date(endTime);
  if (Number.isNaN(newStart.getTime()) || Number.isNaN(newEnd.getTime()) || newStart >= newEnd) {
    return NextResponse.json({ error: 'Invalid start/end time' }, { status: 400 });
  }

  const booking = await prisma.booking.findFirst({
    where: {
      id: bookingId,
      userId: user.id,
    },
    select: {
      id: true,
      status: true,
      startTime: true,
      endTime: true,
      clientName: true,
      clientEmail: true,
      clientPhone: true,
      notes: true,
      eventTypeId:true,manageTokenHash:true,
    },
  });

  if (!booking) {
    return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
  }

  if(booking.eventTypeId||booking.manageTokenHash){
    if(newEnd.getTime()-newStart.getTime()!==booking.endTime.getTime()-booking.startTime.getTime())return NextResponse.json({error:'Keep the appointment duration unchanged.'},{status:400});
    try{const full=await prisma.booking.findUniqueOrThrow({where:{id:booking.id},include:bookingInclude});const result=await changeAppointment(full,{action:'RESCHEDULE',startTime:newStart.toISOString(),version:full.updatedAt.toISOString()});after(()=>processSchedulingJobs(booking.id));return NextResponse.json({booking:{...booking,startTime:result.startTime,endTime:result.endTime,status:result.status}});}catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Unable to reschedule appointment.'},{status:error instanceof SchedulingError?error.status:503});}
  }
  const hostTimeZone = user.timezone ?? 'America/Los_Angeles';


  if (CANCELLED_STATUSES.includes(booking.status as typeof CANCELLED_STATUSES[number])) return NextResponse.json({ error: 'Cancelled appointments cannot be rescheduled.' }, { status: 409 });
  if (newStart.getTime() === new Date(booking.startTime).getTime() && newEnd.getTime() === new Date(booking.endTime).getTime()) return NextResponse.json({ booking });
  const availability = await prisma.availability.findFirst({
    where: { userId: user.id, dayOfWeek: hostBookingWeekday(newStart, hostTimeZone), isActive: true },
  });
  if (!availability) {
    return NextResponse.json({ error: 'No availability defined for the requested day' }, { status: 400 });
  }
  try {
    validateBookingWindow({ start: newStart, end: newEnd, timeZone: hostTimeZone, availability });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Invalid appointment time.' }, { status: 400 });
  }
  const protectedStart = new Date(newStart.getTime() - availability.buffer * 60000);
  const protectedEnd = new Date(newEnd.getTime() + availability.buffer * 60000);
  if (user.googleCalendarConnected) {
    try {
      const busy = await getGoogleCalendarBusyTimes(user.id, protectedStart, protectedEnd, { strict: true });
      if (busy.some(period => protectedStart < period.end && protectedEnd > period.start)) return NextResponse.json({ error: 'Requested slot conflicts with the host calendar.' }, { status: 409 });
    } catch {
      return NextResponse.json({ error: 'Calendar availability could not be verified. Please try again shortly.' }, { status: 503 });
    }
  }
  let updated;
  try {
    updated = await withHostBookingLocks([user.id], async tx => {
      const current = await tx.booking.findUnique({ where: { id: booking.id }, select: { status: true } });
      if (!current || CANCELLED_STATUSES.includes(current.status as typeof CANCELLED_STATUSES[number])) throw new BookingConflictError('Appointment was cancelled or removed.');
      const conflict = await tx.booking.findFirst({ where: {
        ...hostReservationWhere([user.id]), id: { not: booking.id },
        startTime: { lt: protectedEnd }, endTime: { gt: protectedStart },
      } });
      if (conflict) throw new BookingConflictError('Requested slot already booked');
      return tx.booking.update({
    where: { id: booking.id },
    data: {
      startTime: newStart,
      endTime: newEnd,
      status: 'CONFIRMED',
    },
    select: {
      id: true,
      startTime: true,
      endTime: true,
      status: true,
      clientName: true,
      clientEmail: true,
      clientPhone: true,
      notes: true,
      eventTypeId:true,manageTokenHash:true,
    },
  });

    });
  } catch (error) {
    if (error instanceof BookingConflictError) return NextResponse.json({ error: error.message }, { status: 409 });
    console.error('Booking reschedule reservation failed', error);
    return NextResponse.json({ error: 'Unable to reschedule the appointment.' }, { status: 500 });
  }

  // Best-effort Google reschedule: delete old event(s), create replacement, notify attendees.
  try {
    let deletedEvents = await deleteGoogleCalendarEventsByBookingId(user.id, booking.id, 'all');
    if (deletedEvents === 0) {
      deletedEvents = await deleteGoogleCalendarEventsByMatch(
        user.id,
        {
          start: new Date(booking.startTime),
          end: new Date(booking.endTime),
          clientEmail: booking.clientEmail,
          clientName: booking.clientName,
        },
        'all',
      );
    }

    await createGoogleCalendarEvent(user.id, {
      summary: `Session with ${booking.clientName}`,
      description: booking.notes?.trim() || `Meeting with ${booking.clientName}`,
      location: 'Online / Phone',
      start: newStart,
      end: newEnd,
      attendees: [booking.clientEmail.trim()],
      privateExtendedProperties: { bookingId: booking.id },
    });
  } catch (error) {
    console.error('Failed to reschedule Google Calendar event(s):', error);
  }

  const companyName = user.companyName || 'ClientWave';
  const fromAddress = resolveFromDisplayName(companyName, 'booking');
  const timeZone = hostTimeZone;
  const oldStart = new Date(booking.startTime);
  const oldEnd = new Date(booking.endTime);
  const oldDateLabel = oldStart.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone,
  });
  const oldStartLabel = oldStart.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone,
  });
  const oldEndLabel = oldEnd.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone,
  });
  const newDateLabel = newStart.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone,
  });
  const newStartLabel = newStart.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone,
  });
  const newEndLabel = newEnd.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone,
  });

  if (booking.clientEmail) {
    try {
      await sendEmailForUser(user.id, {
        from: fromAddress,
        to: [booking.clientEmail.trim()],
        subject: `Booking rescheduled with ${companyName}`,
        html: `
          <div style="font-family:system-ui,sans-serif; max-width:640px; margin:0 auto; padding:24px;">
            <h1 style="margin-bottom:12px; color:#111;">Booking rescheduled</h1>
            <p style="margin-bottom:6px;">Hi ${escapeHtml(booking.clientName.split(' ')[0] || booking.clientName)},</p>
            <p style="margin-bottom:8px;">Your session was moved:</p>
            <p style="margin:0 0 4px 0;"><strong>Previous:</strong> ${escapeHtml(oldDateLabel)} from ${escapeHtml(oldStartLabel)} - ${escapeHtml(oldEndLabel)} (${escapeHtml(timeZone)})</p>
            <p style="margin:0 0 12px 0;"><strong>New:</strong> ${escapeHtml(newDateLabel)} from ${escapeHtml(newStartLabel)} - ${escapeHtml(newEndLabel)} (${escapeHtml(timeZone)})</p>
            <p style="margin:0;">A calendar update was sent where available.</p>
          </div>
        `,
      });
    } catch (error) {
      console.error('Failed to send booking rescheduled email to client:', error);
    }
  }

  if (user.email) {
    try {
      await sendEmailForUser(user.id, {
        from: fromAddress,
        to: [user.email],
        subject: `Booking rescheduled: ${booking.clientName}`,
        html: `
          <div style="font-family:system-ui,sans-serif; max-width:640px; margin:0 auto; padding:24px;">
            <h1 style="margin-bottom:12px; color:#111;">Booking rescheduled</h1>
            <p style="margin-bottom:4px;">Client: ${escapeHtml(booking.clientName)}</p>
            <p style="margin-bottom:4px;">Email: ${escapeHtml(booking.clientEmail)}</p>
            <p style="margin-bottom:4px;">Phone: ${escapeHtml(booking.clientPhone || '-')}</p>
            <p style="margin-bottom:4px;"><strong>Previous:</strong> ${escapeHtml(oldDateLabel)} ${escapeHtml(oldStartLabel)} - ${escapeHtml(oldEndLabel)} (${escapeHtml(timeZone)})</p>
            <p style="margin-bottom:12px;"><strong>New:</strong> ${escapeHtml(newDateLabel)} ${escapeHtml(newStartLabel)} - ${escapeHtml(newEndLabel)} (${escapeHtml(timeZone)})</p>
            <p style="margin:0;">Notes: ${escapeHtml(booking.notes || 'None')}</p>
          </div>
        `,
      });
    } catch (error) {
      console.error('Failed to send booking rescheduled email to owner:', error);
    }
  }

  return NextResponse.json({ booking: updated });
}
