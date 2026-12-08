import prisma from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { bookingInclude } from "@/services/team-booking";
import { assignedAppointmentEvent } from "@/services/appointment-management";
import {
  eventGoogleBusy,
  eligibleEventHosts,
} from "@/services/team-availability";
import { hostReservationWhere } from "@/lib/booking-reservation-scope";
import { withHostBookingLocks } from "@/services/booking-reservations";
import { queueBookingNotifications } from "@/services/booking-notification-queue";
/** Queue confirmation in the same financial transaction; never trust a browser success screen. */
export async function queuePaidAppointmentConfirmation(
  db: Prisma.TransactionClient,
  invoiceId: string,
) {
  const booking = await db.booking.findUnique({
    where: { invoiceId },
    include: { eventType: true },
  });
  if (!booking) return;
  if (["CANCELLED", "CANCELED", "PAYMENT_EXPIRED"].includes(booking.status)) {
    const changed = await db.booking.update({
      where: { id: booking.id },
      data: {
        status: "PAYMENT_REVIEW",
        googleSyncError:
          "Payment received after the appointment was cancelled or expired. Staff must arrange a refund or a new time.",
      },
      include: { eventType: true },
    });
    await queueBookingNotifications(db, changed, "PAYMENT_REVIEW");
    return;
  }
  if (booking.status !== "PAYMENT_PENDING") return;
  const key = `${booking.id}:PAYMENT_CONFIRM`;
  await db.bookingNotification.upsert({
    where: { key },
    create: {
      bookingId: booking.id,
      key,
      kind: "PAYMENT_CONFIRM",
      dueAt: new Date(),
    },
    update: {},
  });
}
/** Confirm on-time paid reservations or flag late/conflicting payments for staff review, never double-booking. */
export async function confirmPaidAppointment(bookingId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: bookingInclude,
  });
  if (
    !booking ||
    booking.status !== "PAYMENT_PENDING" ||
    booking.invoice?.status !== "PAID"
  )
    return;
  const event = await assignedAppointmentEvent(booking);
  const busy = await eventGoogleBusy(
    event,
    new Date(booking.startTime.getTime() - 480 * 60000),
    new Date(booking.endTime.getTime() + 480 * 60000),
    booking.id,
  );
  const ids = event.hosts.map((host) => host.userId);
  await withHostBookingLocks(ids, async (tx) => {
    const fresh = await tx.booking.findUniqueOrThrow({
      where: { id: booking.id },
      include: {
        ...bookingInclude,
        invoice: { select: { status: true, paidAt: true } },
      },
    });
    if (fresh.status !== "PAYMENT_PENDING" || fresh.invoice?.status !== "PAID")
      return;
    const reservations = await tx.booking.findMany({
      where: {
        AND: [
          hostReservationWhere(ids),
          {
            id: { not: booking.id },
            startTime: {
              lt: new Date(booking.endTime.getTime() + 480 * 60000),
            },
            endTime: {
              gt: new Date(booking.startTime.getTime() - 480 * 60000),
            },
          },
        ],
      },
      include: { participants: { select: { userId: true } } },
    });
    const late =
      !fresh.paymentExpiresAt ||
      !fresh.invoice.paidAt ||
      fresh.invoice.paidAt > fresh.paymentExpiresAt ||
      fresh.startTime <= new Date();
    const conflict =
      eligibleEventHosts(
        event,
        fresh.startTime,
        fresh.endTime,
        reservations,
        busy,
      ).length !== ids.length;
    const saved = await tx.booking.update({
      where: { id: fresh.id },
      data: {
        status: late || conflict ? "PAYMENT_REVIEW" : "CONFIRMED",
        googleSyncError: late
          ? "Payment arrived after the reservation window. Staff must arrange a new time or refund."
          : conflict
            ? "Payment received but a host is no longer available. Staff must arrange a new time or refund."
            : null,
      },
      include: bookingInclude,
    });
    await queueBookingNotifications(
      tx,
      saved,
      late || conflict ? "PAYMENT_REVIEW" : "CONFIRMATION",
    );
  });
}
