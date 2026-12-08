import prisma from "@/lib/prisma";
import { z } from "zod";
import {
  validSchedulingToken,
  schedulingManagementToken,
  schedulingTokenDigest,
} from "@/lib/scheduling-management-token";
import { hostReservationWhere } from "@/lib/booking-reservation-scope";
import {
  bookingInclude,
  type ManagedAppointment,
  appointmentResult,
} from "@/services/team-booking";
import {
  eventInclude,
  eventAvailableSlots,
  eventGoogleBusy,
  eligibleEventHosts,
  type SchedulingEvent,
} from "@/services/team-availability";
import { withHostBookingLocks } from "@/services/booking-reservations";
import { queueBookingNotifications } from "@/services/booking-notification-queue";
import { SchedulingError } from "@/services/scheduling-access";

export const appointmentChangeSchema = z.object({
  action: z.enum(["CANCEL", "RESCHEDULE"]),
  startTime: z.string().datetime({ offset: true }).optional(),
  version: z.string().datetime({ offset: true }),
  reason: z.string().trim().max(1000).optional(),
});
/** Resolve a customer-owned appointment through an expiring, revocable bearer token. */
export async function appointmentFromToken(token: string) {
  if (token.length > 300 || !token.includes("."))
    throw new SchedulingError("Appointment link is invalid or expired.", 404);
  const booking = (await prisma.booking.findUnique({
    where: { id: token.split(".")[0] },
    include: bookingInclude,
  })) as ManagedAppointment | null;
  if (!booking || !validSchedulingToken(token, booking))
    throw new SchedulingError("Appointment link is invalid or expired.", 404);
  return booking;
}
/** Preserve an existing appointment's hosts and duration even if future event settings are edited. */
export async function assignedAppointmentEvent(
  booking: ManagedAppointment,
): Promise<SchedulingEvent> {
  if (!booking.eventTypeId) {
    const host = await prisma.user.findUnique({
      where: { id: booking.userId },
      include: {
        company: { select: eventInclude.company.select },
        availabilities: true,
        availabilityExceptions: true,
      },
    });
    if (!host?.company)
      throw new SchedulingError(
        "Please contact the business to reschedule this appointment.",
        409,
      );
    return {
      id: "legacy:" + booking.userId,
      companyId: host.company.id,
      ownerId: booking.userId,
      slug: host.slug ?? host.id,
      name: "Appointment",
      description: null,
      mode: "INDIVIDUAL",
      timezone: host.timezone,
      duration: Math.round(
        (booking.endTime.getTime() - booking.startTime.getTime()) / 60000,
      ),
      buffer: 0,
      noticeMinutes: 0,
      horizonDays: 180,
      priceCents: 0,
      currency: "usd",
      location: host.location,
      intakeQuestions: [],
      reminderMinutes: [1440, 60],
      active: true,
      createdAt: booking.createdAt,
      updatedAt: booking.updatedAt,
      company: host.company,
      hosts: [
        {
          eventTypeId: "legacy:" + host.id,
          userId: host.id,
          user: host,
          assignedCount: 0,
          lastAssignedAt: null,
          createdAt: booking.createdAt,
        },
      ],
    };
  }
  const event = (await prisma.schedulingEventType.findUnique({
    where: { id: booking.eventTypeId },
    include: eventInclude,
  })) as SchedulingEvent | null;
  if (!event)
    throw new SchedulingError(
      "Booking page is no longer available. Please contact the business.",
      409,
    );
  const ids = booking.participants.length
    ? booking.participants.map((host) => host.userId)
    : [booking.userId];
  const users = (await prisma.user.findMany({
    where: { id: { in: ids }, companyId: event.companyId },
    select: {
      id: true,
      name: true,
      timezone: true,
      googleCalendarConnected: true,
      availabilities: true,
      availabilityExceptions: true,
    },
  })) as Array<SchedulingEvent["hosts"][number]["user"]>;
  if (users.length !== ids.length)
    throw new SchedulingError(
      "A meeting host is no longer available. Please contact the business.",
      409,
    );
  return {
    ...event,
    buffer: Math.max(event.buffer, booking.bufferMinutes),
    duration: Math.round(
      (booking.endTime.getTime() - booking.startTime.getTime()) / 60000,
    ),
    mode: ids.length > 1 ? "COLLECTIVE" : "INDIVIDUAL",
    hosts: users.map((user) => ({
      eventTypeId: event.id,
      userId: user.id,
      user,
      assignedCount: 0,
      lastAssignedAt: null,
      createdAt: event.createdAt,
    })),
  };
}
/** Return only customer-facing details, never tokens, provider credentials, or internal intake definitions. */
export function publicAppointment(booking: ManagedAppointment) {
  return {
    ...appointmentResult(booking),
    name: booking.eventType?.name ?? "Appointment",
    clientName: booking.clientName,
    clientEmail: booking.clientEmail,
    priceCents: booking.priceCents,
    currency: booking.currency,
    location: booking.eventType?.location ?? null,
    timezone:
      booking.eventType?.timezone ??
      booking.participants[0]?.user.timezone ??
      "UTC",
    invoiceStatus: booking.invoice?.status ?? null,
    version: booking.updatedAt,
    hosts: booking.participants.map((host) => ({
      id: host.userId,
      name: host.user.name ?? "Team member",
    })),
    cancelReason: booking.cancelReason,
  };
}
/** List new times while excluding this appointment's own database and Google reservations. */
export async function appointmentRescheduleSlots(
  booking: ManagedAppointment,
  day: string,
) {
  return eventAvailableSlots(
    await assignedAppointmentEvent(booking),
    day,
    undefined,
    booking.id,
  );
}
/** Cancel or reschedule atomically without rewriting an agreed invoice amount or silently refunding payments. */
export async function changeAppointment(
  booking: ManagedAppointment,
  raw: unknown,
  options?:{calendarLease?:{userId:string;until:Date}},
) {
  const input = appointmentChangeSchema.parse(raw);
  if (
    input.action === "CANCEL" &&
    ["CANCELLED", "CANCELED", "PAYMENT_EXPIRED"].includes(booking.status)
  )
    return publicAppointment(booking);
  if (
    input.action === "RESCHEDULE" &&
    input.startTime &&
    new Date(input.startTime).getTime() === booking.startTime.getTime()
  )
    return publicAppointment(booking);
  if (booking.updatedAt.toISOString() !== input.version)
    throw new SchedulingError(
      "Appointment changed. Refresh before making another change.",
      409,
    );
  if (
    booking.startTime <= new Date() ||
    ["COMPLETED", "NO_SHOW"].includes(booking.status)
  )
    throw new SchedulingError("Past appointments cannot be changed here.", 409);
  if (
    input.action === "RESCHEDULE" &&
    !["CONFIRMED", "PAYMENT_REVIEW"].includes(booking.status)
  )
    throw new SchedulingError(
      "Only confirmed appointments can be rescheduled. Complete payment first if required.",
      409,
    );
  if (
    input.action === "RESCHEDULE" &&
    booking.priceCents > 0 &&
    booking.invoice?.status !== "PAID"
  )
    throw new SchedulingError(
      "Payment must be verified before rescheduling a paid appointment.",
      409,
    );
  const event =
    input.action === "RESCHEDULE"
      ? await assignedAppointmentEvent(booking)
      : null;
  const newStart = input.startTime
    ? new Date(input.startTime)
    : booking.startTime;
  const newEnd = event
    ? new Date(newStart.getTime() + event.duration * 60000)
    : booking.endTime;
  if (
    event &&
    (newStart.getTime() < Date.now() + event.noticeMinutes * 60000 ||
      newStart.getTime() > Date.now() + event.horizonDays * 86400000 ||
      newStart.getTime() % 60000 ||
      newStart.getUTCMinutes() % 15)
  )
    throw new SchedulingError("Choose a valid available appointment time.");
  const busy = event
    ? await eventGoogleBusy(
        event,
        new Date(newStart.getTime() - 480 * 60000),
        new Date(newEnd.getTime() + 480 * 60000),
        booking.id,
      )
    : {};
  const ids = booking.participants.length
    ? booking.participants.map((host) => host.userId)
    : [booking.userId];
  const saved = await withHostBookingLocks(ids, async (tx) => {
    if(options?.calendarLease){const account=await tx.user.findUnique({where:{id:options.calendarLease.userId},select:{googleSyncLeaseUntil:true,googleCalendarConnected:true}});if(!account?.googleCalendarConnected||account.googleSyncLeaseUntil?.getTime()!==options.calendarLease.until.getTime())throw new SchedulingError('Calendar connection changed during synchronization.',409);}
    const fresh = await tx.booking.findUniqueOrThrow({
      where: { id: booking.id },
      include: bookingInclude,
    });
    if (fresh.updatedAt.getTime() !== booking.updatedAt.getTime())
      throw new SchedulingError("Appointment changed. Please refresh.", 409);
    if (event) {
      const reservations = await tx.booking.findMany({
        where: {
          AND: [
            hostReservationWhere(ids),
            {
              id: { not: booking.id },
              startTime: { lt: new Date(newEnd.getTime() + 480 * 60000) },
              endTime: { gt: new Date(newStart.getTime() - 480 * 60000) },
            },
          ],
        },
        include: { participants: { select: { userId: true } } },
      });
      if (
        eligibleEventHosts(event, newStart, newEnd, reservations, busy)
          .length !== ids.length
      )
        throw new SchedulingError(
          "This time is no longer available for every meeting host.",
          409,
        );
    }
    if (!fresh.manageTokenHash)
      await tx.booking.update({
        where: { id: booking.id },
        data: {
          manageTokenHash: schedulingTokenDigest(
            schedulingManagementToken(fresh),
          ),
          manageTokenExpiresAt: new Date(
            fresh.endTime.getTime() + 30 * 86400000,
          ),
        },
      });
    const updated = await tx.booking.update({
      where: { id: booking.id },
      data:
        input.action === "CANCEL"
          ? {
              status: "CANCELLED",
              cancelledAt: new Date(),
              cancelReason: input.reason ?? null,
            }
          : {
              status: "CONFIRMED",
              startTime: newStart,
              endTime: newEnd,
              manageTokenExpiresAt: new Date(newEnd.getTime() + 30 * 86400000),
              googleSyncError: null,
            },
      include: bookingInclude,
    });
    if (
      input.action === "CANCEL" &&
      fresh.invoiceId &&
      fresh.status === "PAYMENT_PENDING"
    )
      await tx.invoice.updateMany({
        where: { id: fresh.invoiceId, status: { not: "PAID" } },
        data: { status: "VOID" },
      });
    await queueBookingNotifications(
      tx,
      updated,
      input.action === "CANCEL" ? "CANCELLATION" : "RESCHEDULE",
    );
    return updated;
  });
  return publicAppointment(saved);
}
