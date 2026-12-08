import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { formatInTimeZone } from "date-fns-tz";
import { getGoogleCalendarBusyTimes } from "@/lib/google-calendar";
import { googleBusyExcludingBooking } from "@/lib/google-calendar-events";
import { hostReservationWhere } from "@/lib/booking-reservation-scope";
import {
  hostWorkingWindowContains,
  schedulingDayBounds,
} from "@/lib/team-scheduling";

export const eventInclude = {
  company: {
    select: {
      id: true,
      name: true,
      logoUrl: true,
      primaryColor: true,
      stripeAccountId: true,
      stripePublishableKey: true,
      stripeFeeResponsibility: true,
      stripePaymentMethodCard: true,
    },
  },
  hosts: {
    include: {
      user: {
        select: {
          id: true,
          name: true,
          timezone: true,
          googleCalendarConnected: true,
          availabilities: true,
          availabilityExceptions: true,
        },
      },
    },
  },
} satisfies Prisma.SchedulingEventTypeInclude;
export type SchedulingEvent = Prisma.SchedulingEventTypeGetPayload<{
  include: typeof eventInclude;
}>;
export type HostBusy = Record<string, Array<{ start: Date; end: Date }>>;
export type EventBooking = Prisma.BookingGetPayload<{
  include: { participants: { select: { userId: true } } };
}>;

/** Read fresh external busy times before taking database locks; unavailable calendars are never assumed free. */
export async function eventGoogleBusy(event:SchedulingEvent,start:Date,end:Date,ignoreBookingId?:string,selectedHostId?:string):Promise<HostBusy>{
 const hosts=selectedHostId?event.hosts.filter(host=>host.userId===selectedHostId):event.hosts;
 const results=await Promise.allSettled(hosts.map(async host=>[host.userId,host.user.googleCalendarConnected?ignoreBookingId?await googleBusyExcludingBooking(host.userId,host.user.timezone,start,end,ignoreBookingId):await getGoogleCalendarBusyTimes(host.userId,start,end,{strict:true}):[]] as const));
 const failures=results.filter(result=>result.status==='rejected');
 if(failures.length&&(event.mode!=='ROUND_ROBIN'||failures.length===hosts.length))throw new Error('Connected calendar availability could not be verified. Please try again shortly.');
 return Object.fromEntries(results.map((result,index)=>result.status==='fulfilled'?result.value:[hosts[index].userId,[{start,end}]]));
}
/** Return eligible hosts for a slot, including every participant's working hours, buffers and active reservations. */
export function eligibleEventHosts(
  event: SchedulingEvent,
  start: Date,
  end: Date,
  bookings: EventBooking[],
  busy: HostBusy,
  hostId?: string,
) {
  if (event.mode === "MEMBER" && !hostId) return [];
  return event.hosts.filter((host) => {
    if (hostId && host.userId !== hostId) return false;
    if (!hostWorkingWindowContains(host.user, start, end, event.duration))
      return false;
    const weekday =
      Number(formatInTimeZone(start, host.user.timezone, "i")) % 7;
    const buffer =
      Math.min(
        480,
        Math.max(
          event.buffer,
          host.user.availabilities.find(
            (day) => day.isActive && day.dayOfWeek === weekday,
          )?.buffer ?? 0,
        ),
      ) * 60000;
    const protectedStart = new Date(start.getTime() - buffer),
      protectedEnd = new Date(end.getTime() + buffer);
    if (
      (busy[host.userId] ?? []).some(
        (period) => protectedStart < period.end && protectedEnd > period.start,
      )
    )
      return false;
    return !bookings.some(
      (booking) =>
        (booking.userId === host.userId ||
          booking.participants.some(
            (participant) => participant.userId === host.userId,
          )) &&
        start.getTime() <
          booking.endTime.getTime() +
            Math.max(buffer, (booking.bufferMinutes ?? 0) * 60000) &&
        end.getTime() >
          booking.startTime.getTime() -
            Math.max(buffer, (booking.bufferMinutes ?? 0) * 60000),
    );
  });
}
/** Generate selectable 15-minute start times against one shared event and all host calendars. */
export async function eventAvailableSlots(
  event: SchedulingEvent,
  day: string,
  hostId?: string,
  ignoreBookingId?: string,
) {
  const bounds = schedulingDayBounds(day, event.timezone);
  const now = new Date();
  const max = new Date(now.getTime() + event.horizonDays * 86400000);
  const min = new Date(now.getTime() + event.noticeMinutes * 60000);
  if (bounds.start > max || bounds.end < min) return [];
  if (hostId && event.mode !== "MEMBER")
    throw new Error("This booking page assigns its hosts automatically.");
  if (hostId && !event.hosts.some((host) => host.userId === hostId))
    throw new Error("Selected host is not part of this booking page.");
  const start = new Date(bounds.start.getTime() - 480 * 60000),
    end = new Date(bounds.end.getTime() + 480 * 60000);
  const [busy, bookings] = await Promise.all([
    eventGoogleBusy(event, start, end, ignoreBookingId, hostId),
    prisma.booking.findMany({
      where: {
        AND: [
          hostReservationWhere(
            event.hosts.map((host) => host.userId),
            now,
          ),
          {
            startTime: { lt: end },
            endTime: { gt: start },
            ...(ignoreBookingId ? { id: { not: ignoreBookingId } } : {}),
          },
        ],
      },
      include: { participants: { select: { userId: true } } },
    }),
  ]);
  const slots: Array<{ startTime: string; endTime: string }> = [];
  for (
    let cursor = bounds.start.getTime();
    cursor < bounds.end.getTime();
    cursor += 15 * 60000
  ) {
    const slotStart = new Date(cursor),
      slotEnd = new Date(cursor + event.duration * 60000);
    if (slotStart < min || slotStart > max || slotEnd > bounds.end) continue;
    const eligible = eligibleEventHosts(
      event,
      slotStart,
      slotEnd,
      bookings,
      busy,
      hostId,
    );
    if (
      event.mode === "COLLECTIVE"
        ? eligible.length === event.hosts.length
        : eligible.length > 0
    )
      slots.push({
        startTime: slotStart.toISOString(),
        endTime: slotEnd.toISOString(),
      });
  }
  return slots;
}
