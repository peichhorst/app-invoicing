import { createHash } from "node:crypto";
import { fromZonedTime } from "date-fns-tz";
import { getValidAccessToken } from "@/lib/google-calendar";
export class CalendarRequestError extends Error {
  constructor(public status: number) {
    super(`Google Calendar request failed (${status}).`);
  }
}
export type CalendarRecord = {
  id: string;
  etag?: string;
  status?: string;
  updated?: string;
  summary?: string;
  description?: string;
  location?: string;
  transparency?: string;
  start?: { dateTime?: string; date?: string; timeZone?: string };
  end?: { dateTime?: string; date?: string; timeZone?: string };
  extendedProperties?: { private?: Record<string, string> };
  attendees?: Array<{ email?: string }>;
  conferenceData?: unknown;
};
/** Make bounded authenticated Calendar requests without returning provider error bodies to callers. */
export async function googleCalendarRequest<T>(
  userId: string,
  path: string,
  init: RequestInit = {},
  allowMissing = false,
): Promise<T | null> {
  const token = await getValidAccessToken(userId);
  if (!token) throw new Error("Google Calendar is disconnected.");
  const response = await fetch(
    `https://www.googleapis.com/calendar/v3/${path}`,
    {
      ...init,
      signal: AbortSignal.timeout(10000),
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...init.headers,
      },
    },
  );
  if (allowMissing && (response.status === 404 || response.status === 410))
    return null;
  if (!response.ok) throw new CalendarRequestError(response.status);
  if (response.status === 204) return null;
  return response.json();
}
/** Exclude only this application's own booking events when validating a reschedule. */
export async function googleBusyExcludingBooking(
  userId: string,
  timezone: string,
  start: Date,
  end: Date,
  bookingId: string,
) {
  const busy: Array<{ start: Date; end: Date }> = [];
  let pageToken: string | undefined;
  for (let page = 0; page < 20; page++) {
    const query = new URLSearchParams({
      timeMin: start.toISOString(),
      timeMax: end.toISOString(),
      singleEvents: "true",
      maxResults: "250",
    });
    if (pageToken) query.set("pageToken", pageToken);
    const result = await googleCalendarRequest<{
      items?: CalendarRecord[];
      nextPageToken?: string;
    }>(userId, `calendars/primary/events?${query}`);
    for (const event of result?.items ?? []) {
      if (
        event.status === "cancelled" ||
        event.transparency === "transparent" ||
        event.extendedProperties?.private?.bookingId === bookingId
      )
        continue;
      const eventStart = event.start?.dateTime
        ? new Date(event.start.dateTime)
        : event.start?.date
          ? fromZonedTime(
              event.start.date + "T00:00:00",
              event.start.timeZone ?? timezone,
            )
          : null;
      const eventEnd = event.end?.dateTime
        ? new Date(event.end.dateTime)
        : event.end?.date
          ? fromZonedTime(
              event.end.date + "T00:00:00",
              event.end.timeZone ?? timezone,
            )
          : null;
      if (
        eventStart &&
        eventEnd &&
        Number.isFinite(eventStart.getTime()) &&
        Number.isFinite(eventEnd.getTime())
      )
        busy.push({ start: eventStart, end: eventEnd });
    }
    pageToken = result?.nextPageToken;
    if (!pageToken) return busy;
  }
  throw new Error(
    "Google Calendar contains too many events to verify this time safely.",
  );
}
/** Stable valid Google event IDs make repeated delivery recoverable without duplicate events. */
export function schedulingGoogleEventId(bookingId: string, userId: string) {
  return (
    "a" + createHash("sha256").update(`${bookingId}:${userId}`).digest("hex")
  );
}
