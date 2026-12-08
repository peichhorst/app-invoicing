import prisma from "@/lib/prisma";
import { createHash } from "node:crypto";
import {
  googleCalendarRequest,
  CalendarRequestError,
  type CalendarRecord,
} from "@/lib/google-calendar-events";
import { bookingInclude } from "@/services/team-booking";
import { changeAppointment } from "@/services/appointment-management";
import { withHostBookingLocks } from "@/services/booking-reservations";
import { renewGoogleCalendarWatchIfNeeded } from "@/lib/google-calendar";

type CalendarPage = {
  items?: CalendarRecord[];
  nextPageToken?: string;
  nextSyncToken?: string;
};
/** Apply only this host's mapped appointments. Unrelated calendar events remain provider-owned busy time. */
export async function applyGoogleAppointmentChange(
  userId: string,
  event: CalendarRecord,
  lease?:Date,
) {
  const ownsLease=async()=>{if(!lease)return true;const user=await prisma.user.findUnique({where:{id:userId},select:{googleSyncLeaseUntil:true,googleCalendarConnected:true}});return Boolean(user?.googleCalendarConnected&&user.googleSyncLeaseUntil?.getTime()===lease.getTime());};
  if(!await ownsLease())return;
  let adopting = false;
  let participant = await prisma.bookingParticipant.findFirst({
    where: { userId, googleEventId: event.id },
  });
  if (!participant) {
    const id = event.extendedProperties?.private?.bookingId;
    if (!id) return;
    participant = await prisma.bookingParticipant.findUnique({
      where: { bookingId_userId: { bookingId: id, userId } },
    });
    if (!participant || participant.googleEventId) return;
    adopting = true;
  }
  if (event.etag && participant.googleEtag === event.etag) return;
  const booking = await prisma.booking.findUnique({
    where: { id: participant.bookingId },
    include: bookingInclude,
  });
  if (!booking) return;
  const markSeen = () => lease ? prisma.bookingParticipant.updateMany({where:{bookingId:booking.id,userId,user:{googleSyncLeaseUntil:lease}},data:{googleEventId:event.id,googleEtag:event.etag??null,lastSyncedAt:new Date()}}) : prisma.bookingParticipant.update({
      where: { bookingId_userId: { bookingId: booking.id, userId } },
      data: {
        googleEventId: event.id,
        googleEtag: event.etag ?? null,
        lastSyncedAt: new Date(),
      },
    });
  if (
    !["CONFIRMED"].includes(booking.status) ||
    booking.startTime <= new Date()
  ) {
    await markSeen();
    return;
  }
  const pending = await prisma.bookingNotification.count({
    where: {
      bookingId: booking.id,
      kind: "CALENDAR_SYNC",
      status: { in: ["PENDING", "PROCESSING"] },
    },
  });
  if (pending) {
    await markSeen();
    return;
  }
  const start = event.start?.dateTime ? new Date(event.start.dateTime) : null,
    end = event.end?.dateTime ? new Date(event.end.dateTime) : null;
  if(adopting){
    // Establish a baseline for older events; importing a stale initial event must not rewrite an existing booking.
    if(event.status==='cancelled')return;
    await markSeen();
    const key=`${booking.id}:CALENDAR_BOOTSTRAP:${event.id}`;
    await prisma.bookingNotification.upsert({where:{key},create:{bookingId:booking.id,key,kind:'CALENDAR_SYNC',dueAt:new Date()},update:{}});
    return;
  }
  if (
    event.status !== "cancelled" &&
    start?.getTime() === booking.startTime.getTime() &&
    end?.getTime() === booking.endTime.getTime()
  ) {
    await markSeen();
    return;
  }
  try {
    if (event.status === "cancelled")
      await changeAppointment(booking, {
        action: "CANCEL",
        version: booking.updatedAt.toISOString(),
        reason: "Cancelled in a host’s Google Calendar.",
      },{calendarLease:lease?{userId,until:lease}:undefined});
    else {
      if (
        !start ||
        !end ||
        !Number.isFinite(start.getTime()) ||
        !Number.isFinite(end.getTime()) ||
        end.getTime() - start.getTime() !==
          booking.endTime.getTime() - booking.startTime.getTime()
      )
        throw new Error(
          "A Google Calendar edit changed the appointment duration or made it an all-day event.",
        );
      await changeAppointment(booking, {
        action: "RESCHEDULE",
        version: booking.updatedAt.toISOString(),
        startTime: start.toISOString(),
      },{calendarLease:lease?{userId,until:lease}:undefined});
    }
    await markSeen();
  } catch (error) {
    if(!await ownsLease())return;
    const message =
      "Google Calendar change could not be accepted. The original booking is preserved; review the appointment before making further changes. " +
      (error instanceof Error ? error.message : "");
    const ids = booking.participants.map((p) => p.userId);
    await withHostBookingLocks(
      ids.length ? ids : [booking.userId],
      async (tx) => {
        await tx.booking.update({
          where: { id: booking.id },
          data: { googleSyncError: message.slice(0, 500) },
        });
        const revision = createHash("sha256")
          .update(event.etag ?? JSON.stringify(event))
          .digest("hex");
        for (const kind of ["CALENDAR_SYNC", "CALENDAR_REVIEW_HOSTS"]) {
          const key = `${booking.id}:GOOGLE_REVIEW:${revision}:${kind}`;
          await tx.bookingNotification.upsert({
            where: { key },
            create: {
              bookingId: booking.id,
              key,
              kind,
              dueAt: new Date(),
              payload: {
                startTime: booking.startTime.toISOString(),
                timezone:
                  booking.eventType?.timezone ??
                  booking.participants[0]?.user.timezone ??
                  "UTC",
              },
            },
            update: {},
          });
        }
      },
    );
    await markSeen();
  }
}
/** Incremental sync uses an account lease and advances the cursor only after every page is applied. */
export async function syncGoogleCalendarUser(userId: string) {
  const now = new Date();
  const lease = new Date(now.getTime() + 5 * 60000);
  const claimed = await prisma.user.updateMany({
    where: {
      id: userId,
      googleCalendarConnected: true,
      OR: [
        { googleSyncLeaseUntil: null },
        { googleSyncLeaseUntil: { lt: now } },
      ],
    },
    data: { googleSyncLeaseUntil: lease, googleLastSyncAttemptAt: now },
  });
  if (!claimed.count) return { claimed: false };
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      googleSyncToken: true,
      googleSyncPageToken: true,
      googleSyncFullSince: true,
      googleSyncRequestedAt: true,
    },
  });
  try {
    await renewGoogleCalendarWatchIfNeeded(userId);
    let syncToken = user.googleSyncToken;
    let reset = false;
    let pageToken: string | undefined = user.googleSyncPageToken ?? undefined;
    let nextToken: string | undefined;
    let fullSince =
      user.googleSyncFullSince ?? new Date(now.getTime() - 366 * 86400000);
    const mappings = await prisma.bookingParticipant.findMany({
      where: {
        userId,
        booking: { status: "CONFIRMED", startTime: { gt: now } },
      },
      select: { bookingId: true, googleEventId: true, googleEtag: true },
    });
    const knownBookings = new Set(mappings.map((p) => p.bookingId)),
      knownEvents = new Map(
        mappings
          .filter((p) => p.googleEventId)
          .map((p) => [p.googleEventId, p.googleEtag]),
      );
    if (!syncToken && !user.googleSyncFullSince)
      await prisma.user.updateMany({
        where: { id: userId, googleSyncLeaseUntil: lease },
        data: { googleSyncFullSince: fullSince },
      });
    for (let page = 0; page < 40; page++) {
      const query = new URLSearchParams({
        maxResults: "2500",
        showDeleted: "true",
      });
      if (syncToken) query.set("syncToken", syncToken);
      else query.set("timeMin", fullSince.toISOString());
      if (pageToken) query.set("pageToken", pageToken);
      let result: CalendarPage | null;
      try {
        result = await googleCalendarRequest<CalendarPage>(
          userId,
          `calendars/primary/events?${query}`,
        );
      } catch (error) {
        if (
          error instanceof CalendarRequestError &&
          error.status === 410 &&
          syncToken &&
          !reset
        ) {
          syncToken = null;
          pageToken = undefined;
          fullSince = new Date(now.getTime() - 366 * 86400000);
          reset = true;
          await prisma.user.updateMany({
            where: { id: userId, googleSyncLeaseUntil: lease },
            data: {
              googleSyncToken: null,
              googleSyncPageToken: null,
              googleSyncFullSince: fullSince,
            },
          });
          continue;
        }
        throw error;
      }
      for (const event of result?.items ?? []) {
        if (Date.now() - now.getTime() > 35000) {
          await prisma.user.updateMany({
            where: { id: userId, googleSyncLeaseUntil: lease },
            data: {
              googleSyncLeaseUntil: null,
              googleSyncRequestedAt: new Date(),
            },
          });
          return { claimed: true, synced: false };
        }
        if (event.etag && knownEvents.get(event.id) === event.etag) continue;
        if (
          knownEvents.has(event.id) ||
          knownBookings.has(event.extendedProperties?.private?.bookingId ?? "")
        )
          await applyGoogleAppointmentChange(userId, event, lease);
      }
      pageToken = result?.nextPageToken;
      nextToken = result?.nextSyncToken;
      if (!pageToken) break;
      await prisma.user.updateMany({
        where: { id: userId, googleSyncLeaseUntil: lease },
        data: { googleSyncPageToken: pageToken },
      });
      if (Date.now() - now.getTime() > 35000) break;
    }
    if (pageToken) {
      await prisma.user.updateMany({
        where: { id: userId, googleSyncLeaseUntil: lease },
        data: { googleSyncLeaseUntil: null, googleSyncRequestedAt: new Date() },
      });
      return { claimed: true, synced: false };
    }
    if (!nextToken)
      throw new Error(
        "Calendar synchronization did not finish; its cursor was retained for retry.",
      );
    await prisma.user.updateMany({
      where: { id: userId, googleSyncLeaseUntil: lease },
      data: {
        googleSyncToken: nextToken,
        googleSyncPageToken: null,
        googleSyncFullSince: null,
        googleLastSyncedAt: new Date(),
        googleSyncError: null,
        googleSyncLeaseUntil: null,
      },
    });
    await prisma.user.updateMany({
      where: { id: userId, googleSyncRequestedAt: user.googleSyncRequestedAt },
      data: { googleSyncRequestedAt: null },
    });
    return { claimed: true, synced: true };
  } catch (error) {
    await prisma.user.updateMany({
      where: { id: userId, googleSyncLeaseUntil: lease },
      data: {
        googleSyncError: (error instanceof Error
          ? error.message
          : "Calendar synchronization failed."
        ).slice(0, 500),
      },
    });
    throw error;
  }
}
/** Renew expiring watches and recover lost pushes with periodic incremental polling. */
export async function recoverGoogleCalendarSync() {
  const users = await prisma.user.findMany({
    where: {
      AND: [
        {
          OR: [
            { googleSyncLeaseUntil: null },
            { googleSyncLeaseUntil: { lt: new Date() } },
          ],
        },
      ],
      googleCalendarConnected: true,
      OR: [
        { googleSyncRequestedAt: { not: null } },
        { googleLastSyncedAt: null },
        { googleLastSyncedAt: { lt: new Date(Date.now() - 15 * 60000) } },
        { googleWatchExpiration: null },
        { googleWatchExpiration: { lt: new Date(Date.now() + 86400000) } },
        { googleWatchToken: null },
      ],
    },
    select: { id: true },
    orderBy: { googleLastSyncAttemptAt: { sort: "asc", nulls: "first" } },
    take: 2,
  });
  const outcomes: Array<{ claimed: boolean; synced?: boolean }> = [];
  for (const user of users) {
    try {
      outcomes.push(await syncGoogleCalendarUser(user.id));
    } catch {
      outcomes.push({ claimed: true, synced: false });
    }
  }
  return {
    accounts: users.length,
    synced: outcomes.filter((o) => "synced" in o && o.synced).length,
  };
}
