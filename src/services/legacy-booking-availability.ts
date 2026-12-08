import type { Prisma } from "@prisma/client";
import { formatInTimeZone } from "date-fns-tz";
import {
  validateBookingWindow,
  hostBookingWeekday,
} from "@/lib/scheduling-validation";
import { workingWindowSchema } from "@/lib/team-scheduling";

/** Apply dated host exceptions to the existing individual booking API as well as team pages. */
export async function legacySlotConfiguration(
  db: Pick<Prisma.TransactionClient, "availability" | "availabilityException">,
  userId: string,
  timezone: string,
  start: Date,
  end: Date,
) {
  const dayOfWeek = hostBookingWeekday(start, timezone),
    date = formatInTimeZone(start, timezone, "yyyy-MM-dd");
  const [weekly, exception] = await Promise.all([
    db.availability.findFirst({ where: { userId, dayOfWeek } }),
    db.availabilityException.findUnique({
      where: { userId_date: { userId, date } },
    }),
  ]);
  if (exception?.closed || (!exception && !weekly?.isActive))
    throw new Error("No availability defined for the requested day.");
  const startClock = formatInTimeZone(start, timezone, "HH:mm"),
    endClock = formatInTimeZone(end, timezone, "HH:mm");
  const override = exception
    ? workingWindowSchema
        .array()
        .parse(exception.windows)
        .find(
          (window) =>
            window.startTime <= startClock && window.endTime >= endClock,
        )
    : null;
  if (exception && !override)
    throw new Error(
      "This time is outside the host’s date-specific working hours.",
    );
  const config = {
    dayOfWeek,
    startTime: override?.startTime ?? weekly?.startTime ?? "09:00",
    endTime: override?.endTime ?? weekly?.endTime ?? "17:00",
    duration: weekly?.duration ?? 30,
    buffer: weekly?.buffer ?? 0,
    isActive: true,
  };
  validateBookingWindow({
    start,
    end,
    timeZone: timezone,
    availability: config,
  });
  return config;
}
