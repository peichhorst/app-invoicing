import {
  generateGoogleCalendarUrl,
  generateOutlookCalendarUrl,
} from "@/lib/calendar";
import prisma from "@/lib/prisma";
import type { BookingNotification, Prisma } from "@prisma/client";
import { createHash } from "node:crypto";
import { escapeHtml } from "@/lib/escape-html";
import { resolveAppBaseUrl } from "@/lib/app-url";
import { resolveFromDisplayName } from "@/lib/email";
import { schedulingManagementToken } from "@/lib/scheduling-management-token";
import { syncBookingCalendars } from "@/services/booking-calendar-sync";
import {
  confirmPaidAppointment,
  queuePaidAppointmentConfirmation,
} from "@/services/appointment-payments";
import { queueBookingNotifications } from "@/services/booking-notification-queue";

/** Deliver scheduling mail with provider-level idempotency, bounded retries and explicit development suppression. */
async function sendSchedulingNotification(job: BookingNotification) {
  const booking = await prisma.booking.findUnique({
    where: { id: job.bookingId },
    include: {
      user: { include: { company: { select: { name: true } } } },
      eventType: true,
      participants: {
        include: { user: { select: { name: true, email: true } } },
      },
    },
  });
  if (!booking) return "CANCELLED";
  const snapshot = (job.payload ?? {}) as Record<string, unknown>;
  if (
    job.kind === "REMINDER" &&
    (booking.status !== "CONFIRMED" ||
      booking.startTime <= new Date() ||
      snapshot.startTime !== booking.startTime.toISOString())
  )
    return "CANCELLED";
  if (
    (job.kind.startsWith("CONFIRMATION") ||
      job.kind.startsWith("RESCHEDULE")) &&
    (booking.status !== "CONFIRMED" ||
      snapshot.startTime !== booking.startTime.toISOString())
  )
    return "CANCELLED";
  if(job.kind.startsWith('PAYMENT_REVIEW')&&booking.status!=='PAYMENT_REVIEW')return 'CANCELLED';
  if(job.kind.startsWith('CANCELLATION')&&!['CANCELLED','CANCELED','PAYMENT_EXPIRED'].includes(booking.status))return 'CANCELLED';
  if(job.kind==='CALENDAR_REVIEW_HOSTS'&&!booking.googleSyncError)return 'CANCELLED';
  if (
    job.attempts > 1 &&
    Date.now() - (job.firstAttemptAt??job.createdAt).getTime() > 23 * 60 * 60000
  )
    throw new Error(
      "Email retry safety window expired; review delivery before retrying.",
    );
  const clientAudience =
    job.kind.endsWith("_CLIENT") || job.kind === "REMINDER";
  const to = clientAudience
    ? [booking.clientEmail]
    : [
        ...new Set(
          [
            booking.user.email,
            ...booking.participants.map(
              (participant) => participant.user.email,
            ),
          ].filter((email): email is string => Boolean(email)),
        ),
      ];
  if (!to.length) return "CANCELLED";
  const title =
    job.kind === "CALENDAR_REVIEW_HOSTS"
      ? "Appointment calendar change needs review"
      : job.kind.startsWith("CANCELLATION")
        ? "Appointment cancelled"
        : job.kind.startsWith("PAYMENT_REVIEW")
          ? "Appointment payment needs review"
          : job.kind.startsWith("RESCHEDULE")
            ? "Appointment rescheduled"
            : job.kind === "REMINDER"
              ? "Appointment reminder"
              : "Appointment confirmed";
  const zone =
    typeof snapshot.timezone === "string"
      ? snapshot.timezone
      : booking.user.timezone || "UTC";
  const start = new Date(
    typeof snapshot.startTime === "string"
      ? snapshot.startTime
      : booking.startTime,
  );
  const formatted = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    dateStyle: "full",
    timeStyle: "short",
  }).format(start);
  const base = resolveAppBaseUrl();
  const link = clientAudience
    ? `${base}/schedule/manage/${schedulingManagementToken(booking)}`
    : `${base}/dashboard/scheduling/booking-pages`;
  const eventName =
    typeof snapshot.eventName === "string"
      ? snapshot.eventName
      : (booking.eventType?.name ?? "Appointment");
  const hosts =
    booking.participants
      .map((participant) => participant.user.name)
      .filter(Boolean)
      .join(", ") ||
    booking.user.name ||
    "Your host";
  const calendarEvent = {
    title: eventName,
    description: `Appointment with ${hosts}`,
    location: typeof snapshot.location === "string" ? snapshot.location : "",
    startTime: start,
    endTime: booking.endTime,
    attendeeEmail: booking.clientEmail,
    attendeeName: booking.clientName,
  };
  const calendarLinks =
    clientAudience && ["CONFIRMED"].includes(booking.status)
      ? `<p><a href="${escapeHtml(generateGoogleCalendarUrl(calendarEvent))}">Add to Google Calendar</a> · <a href="${escapeHtml(generateOutlookCalendarUrl(calendarEvent))}">Add to Outlook</a> · <a href="${escapeHtml(base + "/api/calendar/ics?bookingId=" + encodeURIComponent(booking.id))}">Download calendar event</a></p>`
      : "";
  const html = `<div style="font-family:system-ui,sans-serif;max-width:640px;margin:auto;padding:24px"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(eventName)}</p><p>${escapeHtml(formatted)} (${escapeHtml(zone)})</p><p>With: ${escapeHtml(hosts)}</p>${snapshot.location ? `<p>Location: ${escapeHtml(snapshot.location)}</p>` : ""}${!clientAudience ? `<p>Customer: ${escapeHtml(booking.clientName)} (${escapeHtml(booking.clientEmail)})</p>` : ""}${job.kind.startsWith("PAYMENT_REVIEW") ? "<p>Payment was received but the appointment is not confirmed. Please arrange a new time or a refund with the business.</p>" : ""}${job.kind.startsWith("CANCELLATION") && booking.priceCents > 0 ? "<p>Cancellation does not automatically issue a refund. Contact the business about its refund policy.</p>" : ""}<p><a href="${escapeHtml(link)}">${clientAudience ? "View or manage appointment" : "Open team appointments"}</a></p>${calendarLinks}</div>`;
  if (
    process.env.NODE_ENV === "test" ||
    (process.env.NODE_ENV !== "production" &&
      process.env.ENABLE_DEV_EMAIL !== "true")
  )
    return "SUPPRESSED";
  if (!process.env.RESEND_API_KEY)
    throw new Error("Scheduling email provider is not configured.");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    signal: AbortSignal.timeout(10000),
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
      "Idempotency-Key": createHash("sha256").update(job.key).digest("hex"),
    },
    body: JSON.stringify({
      from: resolveFromDisplayName(
        booking.user.company?.name ?? booking.user.name,
        "booking",
      ),
      to,
      reply_to: booking.user.email,
      subject: `${title}: ${eventName}`,
      html,
    }),
  });
  if (!response.ok)
    throw new Error(`Scheduling email delivery failed (${response.status}).`);
  return "SENT";
}

/** Claim a small durable batch; concurrent workers cannot deliver the same job simultaneously. */
async function claimSchedulingJobs(
  bookingId?: string,
  limit = 24,
): Promise<BookingNotification[]> {
  const now = new Date();
  await prisma.bookingNotification.updateMany({
    where: {
      status: "PROCESSING",
      lockedAt: { lt: new Date(now.getTime() - 5 * 60000) },
      attempts: { gte: 5 },
    },
    data: {
      status: "FAILED",
      lockedAt: null,
      error:
        "Worker lease expired after the final delivery attempt; review delivery before retrying.",
    },
  });
  await prisma.bookingNotification.updateMany({
    where: {
      status: "PROCESSING",
      lockedAt: { lt: new Date(now.getTime() - 5 * 60000) },
      attempts: { lt: 5 },
    },
    data: { status: "PENDING", lockedAt: null },
  });
  return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const candidates = await tx.bookingNotification.findMany({
      where: {
        status: "PENDING",
        dueAt: { lte: now },
        attempts: { lt: 5 },
        ...(bookingId ? { bookingId } : {}),
      },
      orderBy: [{ dueAt: "asc" }, { createdAt: "asc" }],
      take: limit,
    });
    const claimed: BookingNotification[] = [];
    for (const job of candidates) {
      const result = await tx.bookingNotification.updateMany({
        where: { id: job.id, status: "PENDING" },
        data: {
          status: "PROCESSING",
          lockedAt: now,
          attempts: { increment: 1 },
        firstAttemptAt:job.firstAttemptAt??now,
        },
      });
      if (result.count)
        claimed.push({ ...job, attempts: job.attempts + 1, lockedAt: now, firstAttemptAt:job.firstAttemptAt??now });
    }
    return claimed;
  });
}
/** Process independent jobs after a booking response or from the authenticated recovery cron. */
export async function processSchedulingJobs(bookingId?: string) {
  const jobs = await claimSchedulingJobs(bookingId);
  let completed = 0,
    failed = 0;
  for (let offset = 0; offset < jobs.length; offset += 3)
    await Promise.all(
      jobs.slice(offset, offset + 3).map(async (job) => {
        try {
          let status = "SENT";
          if (job.kind === "CALENDAR_SYNC")
            await syncBookingCalendars(job.bookingId);
          else if (job.kind === "PAYMENT_CONFIRM")
            await confirmPaidAppointment(job.bookingId);
          else status = await sendSchedulingNotification(job);
          await prisma.bookingNotification.updateMany({
            where: { id: job.id, status: "PROCESSING", lockedAt: job.lockedAt },
            data: {
              status,
              sentAt: status === "SENT" ? new Date() : null,
              lockedAt: null,
              error: null,
            },
          });
          completed++;
        } catch (error) {
          const message =
            error instanceof Error ? error.message : "Scheduling job failed";
          const exhausted = job.attempts >= 5;
          await prisma.bookingNotification.updateMany({
            where: { id: job.id, status: "PROCESSING", lockedAt: job.lockedAt },
            data: {
              status: exhausted ? "FAILED" : "PENDING",
              error: message.slice(0, 1000),
              lockedAt: null,
              dueAt: new Date(
                Date.now() + Math.min(60, 2 ** job.attempts) * 60000,
              ),
            },
          });
          if (job.kind === "CALENDAR_SYNC")
            await prisma.booking.updateMany({
              where: { id: job.bookingId },
              data: { googleSyncError: message.slice(0, 500) },
            });
          if (exhausted && job.kind === "PAYMENT_CONFIRM")
            await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
              const booking = await tx.booking.findUnique({
                where: { id: job.bookingId },
                include: {
                  eventType: true,
                  invoice: { select: { status: true } },
                },
              });
              if (
                booking?.status === "PAYMENT_PENDING" &&
                booking.invoice?.status === "PAID"
              ) {
                const changed = await tx.booking.update({
                  where: { id: booking.id },
                  data: {
                    status: "PAYMENT_REVIEW",
                    googleSyncError:
                      "Payment received, but calendar confirmation needs staff review.",
                  },
                  include: { eventType: true },
                });
                await queueBookingNotifications(tx, changed, "PAYMENT_REVIEW");
              }
            });
          failed++;
        }
      }),
    );
  return { claimed: jobs.length, completed, failed };
}
/** Expire unpaid checkout holds and recover a paid appointment if its original callback was interrupted. */
export async function maintainSchedulingReservations() {
  const now = new Date();
  const expired = await prisma.booking.findMany({
    where: {
      status: "PAYMENT_PENDING",
      paymentExpiresAt: { lte: now },
      OR: [
        { invoiceId: null },
        { invoice: { is: { status: { not: "PAID" } } } },
      ],
    },
    select: { id: true, invoiceId: true },
    take: 100,
  });
  for (const booking of expired)
    await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const changed = await tx.booking.updateMany({
        where: {
          id: booking.id,
          status: "PAYMENT_PENDING",
          OR: [
            { invoiceId: null },
            { invoice: { is: { status: { not: "PAID" } } } },
          ],
        },
        data: { status: "PAYMENT_EXPIRED" },
      });
      if (changed.count && booking.invoiceId)
        await tx.invoice.updateMany({
          where: { id: booking.invoiceId, status: { not: "PAID" } },
          data: { status: "VOID" },
        });
    });
  const paid = await prisma.booking.findMany({
    where: { status: "PAYMENT_PENDING", invoice: { is: { status: "PAID" } } },
    select: { invoiceId: true },
    take: 100,
  });
  for (const booking of paid)
    if (booking.invoiceId)
      await prisma.$transaction((tx: Prisma.TransactionClient) =>
        queuePaidAppointmentConfirmation(tx, booking.invoiceId!),
      );
  await prisma.rateLimitBucket.deleteMany({
    where: { expiresAt: { lt: now } },
  });
  return { expired: expired.length, recovered: paid.length };
}
