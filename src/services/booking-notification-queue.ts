import type { Prisma } from "@prisma/client";

type QueueBooking = {
  user?: { timezone: string };
  id: string;
  startTime: Date;
  endTime: Date;
  updatedAt?: Date;
  eventType?: {
    reminderMinutes: unknown;
    name: string;
    timezone: string;
    location: string | null;
  } | null;
};
/** Enqueue deduplicated booking lifecycle and reminder work in the reservation transaction. */
export async function queueBookingNotifications(
  tx: Prisma.TransactionClient,
  booking: QueueBooking,
  kind: "CONFIRMATION" | "RESCHEDULE" | "CANCELLATION" | "PAYMENT_REVIEW",
) {
  const now = new Date();
  await tx.bookingNotification.updateMany({
    where: {
      bookingId: booking.id,
      status: "PENDING",
      kind: {
        in: [
          "REMINDER",
          "CONFIRMATION_CLIENT",
          "CONFIRMATION_HOSTS",
          "RESCHEDULE_CLIENT",
          "RESCHEDULE_HOSTS",
          "CALENDAR_SYNC",
        ],
      },
    },
    data: { status: "CANCELLED" },
  });
  const version = `${booking.startTime.toISOString()}:${booking.updatedAt?.toISOString() ?? "initial"}`;
  const payload = {
    eventName: booking.eventType?.name ?? "Appointment",
    timezone: booking.eventType?.timezone ?? booking.user?.timezone ?? "UTC",
    location: booking.eventType?.location ?? null,
    startTime: booking.startTime.toISOString(),
    endTime: booking.endTime.toISOString(),
  };
  for (const audience of ["CLIENT", "HOSTS"])
    await tx.bookingNotification.upsert({
      where: { key: `${booking.id}:${kind}:${version}:${audience}` },
      create: {
        bookingId: booking.id,
        key: `${booking.id}:${kind}:${version}:${audience}`,
        kind: `${kind}_${audience}`,
        dueAt: now,
        payload,
      },
      update: {},
    });
  await tx.bookingNotification.upsert({
    where: { key: `${booking.id}:CALENDAR:${kind}:${version}` },
    create: {
      bookingId: booking.id,
      key: `${booking.id}:CALENDAR:${kind}:${version}`,
      kind: "CALENDAR_SYNC",
      dueAt: now,
      payload,
    },
    update: {},
  });
  if (kind === "CONFIRMATION" || kind === "RESCHEDULE") {
    const minutes = Array.isArray(booking.eventType?.reminderMinutes)
      ? booking.eventType.reminderMinutes.filter(
          (value): value is number =>
            typeof value === "number" && Number.isInteger(value) && value > 0,
        )
      : [1440, 60];
    for (const reminder of minutes) {
      const dueAt = new Date(booking.startTime.getTime() - reminder * 60000);
      if (dueAt <= now) continue;
      const key = `${booking.id}:REMINDER:${version}:${reminder}`;
      await tx.bookingNotification.upsert({
        where: { key },
        create: {
          bookingId: booking.id,
          key,
          kind: "REMINDER",
          dueAt,
          payload,
        },
        update: { status: "PENDING", dueAt, payload },
      });
    }
  }
}
