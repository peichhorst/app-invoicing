import prisma from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { formatInTimeZone } from "date-fns-tz";
import {
  appointmentRequestSchema,
  validateIntakeAnswers,
  schedulingDayBounds,
} from "@/lib/team-scheduling";
import {
  schedulingManagementToken,
  schedulingTokenDigest,
} from "@/lib/scheduling-management-token";
import { hostReservationWhere } from "@/lib/booking-reservation-scope";
import { generateUniqueShortCode } from "@/lib/shortcodes";
import { SchedulingError } from "@/services/scheduling-access";
import {
  eventInclude,
  eventGoogleBusy,
  eligibleEventHosts,
  type SchedulingEvent,
} from "@/services/team-availability";
import { withHostBookingLocks } from "@/services/booking-reservations";
import { queueBookingNotifications } from "@/services/booking-notification-queue";

const bookingInclude = {
  invoice: { select: { shortCode: true, status: true } },
  eventType: true,
  participants: {
    include: { user: { select: { id: true, name: true, timezone: true } } },
  },
} satisfies Prisma.BookingInclude;
export type ManagedAppointment = Prisma.BookingGetPayload<{
  include: typeof bookingInclude;
}>;
export { bookingInclude };
/** Build a customer-safe response; the management URL is the only bearer credential returned. */
export function appointmentResult(booking: ManagedAppointment) {
  return {
    bookingId: booking.id,
    status: booking.status,
    startTime: booking.startTime,
    endTime: booking.endTime,
    manageUrl: `/schedule/manage/${schedulingManagementToken(booking)}`,
    checkoutUrl: booking.invoice?.shortCode
      ? `/p/${booking.invoice.shortCode}`
      : null,
    paymentExpiresAt: booking.paymentExpiresAt,
  };
}
/** Recheck a slot against current booking rules and require a published price/version acknowledgment. */
export function validateEventSlot(
  event: SchedulingEvent,
  start: Date,
  hostId?: string,
) {
  const now = new Date();
  if (
    start.getTime() < now.getTime() + event.noticeMinutes * 60000 ||
    start.getTime() > now.getTime() + event.horizonDays * 86400000
  )
    throw new SchedulingError(
      "Choose a time within this booking page’s notice and booking limits.",
    );
  if (
    start.getTime() % 60000 ||
    Number(formatInTimeZone(start, event.timezone, "mm")) % 15
  )
    throw new SchedulingError("Choose one of the available appointment times.");
  if (event.mode === "MEMBER" && !hostId)
    throw new SchedulingError("Choose a team member.");
  if (
    hostId &&
    (event.mode !== "MEMBER" ||
      !event.hosts.some((host) => host.userId === hostId))
  )
    throw new SchedulingError(
      "Selected team member is not available on this booking page.",
    );
}
/** Reserve eligible hosts and the invoice/lead/customer records atomically, including round-robin assignment. */
export async function reserveTeamAppointment(slug: string, raw: unknown) {
  const input = appointmentRequestSchema.parse(raw);
  const event = (await prisma.schedulingEventType.findUnique({
    where: { slug },
    include: eventInclude,
  })) as SchedulingEvent | null;
  if (!event?.active || !event.hosts.length)
    throw new SchedulingError("Booking page not found.", 404);
  const previous = await prisma.booking.findUnique({
    where: { requestKey: input.requestKey },
    include: bookingInclude,
  });
  if (previous) {
    if (
      previous.eventTypeId !== event.id ||
      previous.clientEmail.toLowerCase() !== input.clientEmail.toLowerCase() ||
      previous.startTime.getTime() !== new Date(input.startTime).getTime()
    )
      throw new SchedulingError("This request key has already been used.", 409);
    return appointmentResult(previous);
  }
  if (input.eventVersion !== event.updatedAt.toISOString())
    throw new SchedulingError(
      "This booking page changed. Refresh and review the details before booking.",
      409,
    );
  validateEventSlot(event, new Date(input.startTime), input.hostId);
  let answers;
  try {
    answers = validateIntakeAnswers(event.intakeQuestions, input.answers);
  } catch (error) {
    throw new SchedulingError(
      error instanceof Error ? error.message : "Invalid intake answers.",
    );
  }
  if (
    event.priceCents > 0 &&
    (!event.company.stripeAccountId ||
      !event.company.stripePublishableKey ||
      event.company.stripePaymentMethodCard === false)
  )
    throw new SchedulingError(
      "Online payment is not configured for this appointment.",
      409,
    );
  const start = new Date(input.startTime),
    end = new Date(start.getTime() + event.duration * 60000);
  const bounds = schedulingDayBounds(
    formatInTimeZone(start, event.timezone, "yyyy-MM-dd"),
    event.timezone,
  );
  if (end > bounds.end)
    throw new SchedulingError(
      "Appointment cannot cross the booking page’s calendar day.",
    );
  const busy = await eventGoogleBusy(
    event,
    new Date(start.getTime() - 480 * 60000),
    new Date(end.getTime() + 480 * 60000),
    undefined,input.hostId,
  );
  const lockIds = [
    ...event.hosts.map((host) => host.userId),
    `customer:${event.companyId}:${input.clientEmail.toLowerCase()}`,
  ];
  return withHostBookingLocks(lockIds, async (tx) => {
    const repeated = await tx.booking.findUnique({
      where: { requestKey: input.requestKey },
      include: bookingInclude,
    });
    if (repeated) {
      if (
        repeated.eventTypeId !== event.id ||
        repeated.clientEmail.toLowerCase() !==
          input.clientEmail.toLowerCase() ||
        repeated.startTime.getTime() !== start.getTime()
      )
        throw new SchedulingError(
          "This request key has already been used.",
          409,
        );
      return appointmentResult(repeated);
    }
    const fresh = await tx.schedulingEventType.findUnique({
      where: { id: event.id },
      include: eventInclude,
    });
    if (
      !fresh?.active ||
      fresh.updatedAt.getTime() !== event.updatedAt.getTime()
    )
      throw new SchedulingError(
        "Booking settings changed. Please refresh.",
        409,
      );
    const reservations = await tx.booking.findMany({
      where: {
        AND: [
          hostReservationWhere(event.hosts.map((host) => host.userId)),
          {
            startTime: { lt: new Date(end.getTime() + 480 * 60000) },
            endTime: { gt: new Date(start.getTime() - 480 * 60000) },
          },
        ],
      },
      include: { participants: { select: { userId: true } } },
    });
    const eligible = eligibleEventHosts(
      fresh,
      start,
      end,
      reservations,
      busy,
      input.hostId,
    );
    if (
      !eligible.length ||
      (event.mode === "COLLECTIVE" && eligible.length !== fresh.hosts.length)
    )
      throw new SchedulingError(
        "This appointment time is no longer available.",
        409,
      );
    const assigned =
      event.mode === "COLLECTIVE"
        ? eligible
        : [...eligible]
            .sort(
              (a, b) =>
                (a.lastAssignedAt?.getTime() ?? 0) -
                  (b.lastAssignedAt?.getTime() ?? 0) ||
                a.userId.localeCompare(b.userId),
            )
            .slice(0, 1);
    const now = new Date();
    const booking = await tx.booking.create({
      data: {
        userId: assigned[0].userId,
        eventTypeId: event.id,
        requestKey: input.requestKey,
        clientName: input.clientName,
        clientEmail: input.clientEmail,
        clientPhone: input.clientPhone || null,
        notes: input.notes || null,
        startTime: start,
        endTime: end,
        status: event.priceCents > 0 ? "PAYMENT_PENDING" : "CONFIRMED",
        paymentExpiresAt:
          event.priceCents > 0 ? new Date(now.getTime() + 15 * 60000) : null,
        intakeAnswers: answers,
        priceCents: event.priceCents,
        bufferMinutes: event.buffer,
        currency: event.currency,
        createdAt: now,
        manageTokenExpiresAt: new Date(end.getTime() + 30 * 86400000),
        participants: {
          create: assigned.map((host) => ({ userId: host.userId })),
        },
      },
    });
    let client = await tx.client.findFirst({
      where: {
        companyId: event.companyId,
        email: { equals: input.clientEmail, mode: "insensitive" },
        archived: false,
      },
    });
    if (event.priceCents > 0) {
      if (!client)
        client = await tx.client.create({
          data: {
            companyId: event.companyId,
            assignedToId: assigned[0].userId,
            contactName: input.clientName,
            email: input.clientEmail,
            phone: input.clientPhone || null,
            source: "Scheduling",
            isLead: false,
            status: "active",
          },
        });
      const dollars = event.priceCents / 100;
      const invoice = await tx.invoice.create({
        data: {
          userId: event.ownerId,
          clientId: client.id,
          invoiceNumber: `APPT-${booking.id}`,
          title: event.name,
          status: "OPEN",
          issueDate: now,
          dueDate: start,
          currency: "USD",
          subTotal: dollars,
          total: dollars,
          taxAmount: 0,
          shortCode: await generateUniqueShortCode(tx, 12),
          stripeFeeResponsibility: event.company.stripeFeeResponsibility,
          items: {
            create: {
              name: event.name,
              description: event.name,
              quantity: 1,
              unitPrice: dollars,
              taxRate: 0,
              total: dollars,
            },
          },
        },
      });
      await tx.booking.update({
        where: { id: booking.id },
        data: { invoiceId: invoice.id },
      });
    } else if (!client) {
      const lead = await tx.lead.findFirst({
        where: {
          companyId: event.companyId,
          email: { equals: input.clientEmail, mode: "insensitive" },
        },
      });
      if (!lead)
        await tx.lead.create({
          data: {
            companyId: event.companyId,
            assignedToId: assigned[0].userId,
            email: input.clientEmail,
            name: input.clientName,
            companyName: input.clientName,
            phone: input.clientPhone || null,
            source: "Team Booking Page",
            status: "new",
            notes: input.notes || null,
          },
        });
    }
    await tx.booking.update({
      where: { id: booking.id },
      data: {
        manageTokenHash: schedulingTokenDigest(
          schedulingManagementToken(booking),
        ),
      },
    });
    for (const host of assigned)
      await tx.schedulingHost.update({
        where: {
          eventTypeId_userId: { eventTypeId: event.id, userId: host.userId },
        },
        data: { assignedCount: { increment: 1 }, lastAssignedAt: now },
      });
    const saved = await tx.booking.findUniqueOrThrow({
      where: { id: booking.id },
      include: bookingInclude,
    });
    if (saved.status === "CONFIRMED")
      await queueBookingNotifications(tx, saved, "CONFIRMATION");
    return appointmentResult(saved);
  });
}
