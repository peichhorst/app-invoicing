import prisma from "@/lib/prisma";
import {
  googleCalendarRequest,
  schedulingGoogleEventId,
  type CalendarRecord,
} from "@/lib/google-calendar-events";
/** Adopt legacy booking events or update a deterministic event for each connected participant. */
export async function syncBookingCalendars(bookingId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      eventType: true,
      user: {
        select: {
          id: true,
          name: true,
          timezone: true,
          googleCalendarConnected: true,
        },
      },
      participants: {
        include: {
          user: {
            select: { id: true, timezone: true, googleCalendarConnected: true },
          },
        },
      },
    },
  });
  if (!booking) return;
  const participants = booking.participants.length
    ? booking.participants
    : [{ userId: booking.userId, googleEventId: null, user: booking.user }];
  await Promise.all(
    participants.map(async (participant: (typeof participants)[number]) => {
      if (!participant.user.googleCalendarConnected) return;
      let eventId = participant.googleEventId;
      let current: CalendarRecord | null = null;
      if (eventId)
        current = await googleCalendarRequest<CalendarRecord>(
          participant.userId,
          `calendars/primary/events/${encodeURIComponent(eventId)}`,
          {},
          true,
        );
      else {
        const query = new URLSearchParams({
          privateExtendedProperty: `bookingId=${booking.id}`,
          maxResults: "20",
        });
        const legacy = await googleCalendarRequest<{
          items?: CalendarRecord[];
        }>(participant.userId, `calendars/primary/events?${query}`);
        current =
          legacy?.items?.find((item) => item.status !== "cancelled") ?? null;
        eventId =
          current?.id ??
          schedulingGoogleEventId(booking.id, participant.userId);
      }
      const cancelled = [
        "CANCELLED",
        "CANCELED",
        "PAYMENT_EXPIRED",
        "PAYMENT_REVIEW",
      ].includes(booking.status);
      if (cancelled) {
        if (current)
          await googleCalendarRequest(
            participant.userId,
            `calendars/primary/events/${encodeURIComponent(eventId!)}?sendUpdates=none`,
            { method: "DELETE" },
            true,
          );
      } else if (
        ["CONFIRMED", "COMPLETED", "NO_SHOW"].includes(booking.status)
      ) {
        const attendees =
          current?.attendees ??
          (participant.userId === booking.userId
            ? [{ email: booking.clientEmail }]
            : []);
        const data = {
          summary:
            booking.eventType?.name ?? `Appointment with ${booking.clientName}`,
          description: `ClientWave booking: ${booking.id}\nCustomer: ${booking.clientName} (${booking.clientEmail})\n${booking.notes ?? ""}`,
          location:
            booking.eventType?.location ?? current?.location ?? undefined,
          start: {
            dateTime: booking.startTime.toISOString(),
            timeZone: participant.user.timezone,
          },
          end: {
            dateTime: booking.endTime.toISOString(),
            timeZone: participant.user.timezone,
          },
          attendees,
          extendedProperties: {
            private: {
              ...current?.extendedProperties?.private,
              bookingId: booking.id,
              clientwave: "true",
              hostId: participant.userId,
            },
          },
          conferenceData: current?.conferenceData,
        };
        const result = current
          ? await googleCalendarRequest<CalendarRecord>(
              participant.userId,
              `calendars/primary/events/${encodeURIComponent(eventId!)}?sendUpdates=none&conferenceDataVersion=1`,
              { method: "PUT", body: JSON.stringify(data) },
            )
          : await googleCalendarRequest<CalendarRecord>(
              participant.userId,
              "calendars/primary/events?sendUpdates=none",
              {
                method: "POST",
                body: JSON.stringify({ ...data, id: eventId }),
              },
            ).catch(async (error) => {
              if (error instanceof Error && error.message.includes("(409)"))
                return googleCalendarRequest<CalendarRecord>(
                  participant.userId,
                  `calendars/primary/events/${encodeURIComponent(eventId!)}`,
                );
              throw error;
            });
        current = result;
      } else return;
      await prisma.bookingParticipant.upsert({
        where: {
          bookingId_userId: {
            bookingId: booking.id,
            userId: participant.userId,
          },
        },
        create: {
          bookingId: booking.id,
          userId: participant.userId,
          googleEventId: eventId,
          googleEtag: current?.etag ?? null,
          lastSyncedAt: new Date(),
        },
        update: {
          googleEventId: eventId,
          googleEtag: current?.etag ?? null,
          lastSyncedAt: new Date(),
        },
      });
    }),
  );
  await prisma.booking.updateMany({
    where: {
      id: booking.id,
      googleSyncError: { not: null },
      NOT: { googleSyncError: { startsWith: "Google Calendar change" } },
    },
    data: { googleSyncError: null },
  });
}
