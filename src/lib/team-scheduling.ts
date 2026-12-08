import { z } from "zod";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";

export const schedulingModeSchema = z.enum([
  "INDIVIDUAL",
  "MEMBER",
  "ROUND_ROBIN",
  "COLLECTIVE",
]);
const timeSchema = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
export const workingWindowSchema = z
  .object({ startTime: timeSchema, endTime: timeSchema })
  .refine(
    (window) => window.endTime > window.startTime,
    "End time must follow start time.",
  );
export const intakeQuestionSchema = z
  .object({
    id: z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/),
    label: z.string().trim().min(1).max(200),
    type: z.enum(["TEXT", "TEXTAREA", "SELECT", "CHECKBOX"]),
    required: z.boolean().default(false),
    options: z.array(z.string().trim().min(1).max(200)).max(20).default([]),
  })
  .refine(
    (question) => question.type !== "SELECT" || question.options.length > 0,
    "Select questions need options.",
  );
export const eventTypeSchema = z
  .object({
    name: z.string().trim().min(1).max(150),
    slug: z
      .string()
      .trim()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .max(100)
      .optional(),
    description: z.string().trim().max(2000).nullish(),
    mode: schedulingModeSchema,
    timezone: z
      .string()
      .max(100)
      .refine((zone) => {
        try {
          new Intl.DateTimeFormat("en-US", { timeZone: zone });
          return true;
        } catch {
          return false;
        }
      }, "Choose a valid time zone."),
    duration: z.number().int().min(5).max(480),
    buffer: z.number().int().min(0).max(480).default(0),
    noticeMinutes: z.number().int().min(0).max(10080).default(60),
    horizonDays: z.number().int().min(1).max(180).default(60),
    priceCents: z.number().int().min(0).max(10000000).default(0),
    currency: z.literal("usd").default("usd"),
    location: z.string().trim().max(500).nullish(),
    active: z.boolean().default(true),
    hostIds: z
      .array(z.string().min(1))
      .min(1)
      .max(10)
      .refine(
        (ids) => new Set(ids).size === ids.length,
        "Choose each host once.",
      ),
    intakeQuestions: z
      .array(intakeQuestionSchema)
      .max(10)
      .default([])
      .refine(
        (questions) =>
          new Set(questions.map((q) => q.id)).size === questions.length,
        "Question IDs must be unique.",
      ),
    reminderMinutes: z
      .array(z.number().int().min(1).max(10080))
      .max(5)
      .default([1440, 60])
      .transform((values) => [...new Set(values)].sort((a, b) => b - a)),
  })
  .refine(
    (event) => event.mode !== "INDIVIDUAL" || event.hostIds.length === 1,
    "Individual pages require exactly one host.",
  )
  .refine(
    (event) => event.mode !== "COLLECTIVE" || event.hostIds.length >= 2,
    "Collective pages require at least two hosts.",
  );
export type SchedulingEventInput = z.infer<typeof eventTypeSchema>;
export const dateKeySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((day) => {
    const date = new Date(day + "T12:00:00Z");
    return (
      !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === day
    );
  }, "Choose a valid calendar date.");
export const exceptionSchema = z
  .object({
    date: dateKeySchema,
    closed: z.boolean(),
    windows: z.array(workingWindowSchema).max(5).default([]),
  })
  .refine(
    (value) => value.closed || value.windows.length > 0,
    "Add working hours or mark the day unavailable.",
  )
  .refine((value) => {
    const windows = [...value.windows].sort((a, b) =>
      a.startTime.localeCompare(b.startTime),
    );
    return windows.every(
      (window, index) =>
        index === 0 || window.startTime >= windows[index - 1].endTime,
    );
  }, "Working-hour windows must not overlap.");
export const appointmentRequestSchema = z.object({
  requestKey: z.string().uuid(),
  eventVersion: z.string().datetime({ offset: true }),
  clientName: z.string().trim().min(1).max(200),
  clientEmail: z.string().trim().email().max(254),
  clientPhone: z.string().trim().max(50).optional(),
  notes: z.string().trim().max(5000).optional(),
  startTime: z.string().datetime({ offset: true }),
  hostId: z.string().optional(),
  answers: z
    .record(z.string(), z.union([z.string().max(5000), z.boolean()]))
    .default({}),
});

/** Validate submitted answers against the event's current intake definition, keeping a label snapshot. */
export function validateIntakeAnswers(
  questions: unknown,
  answers: Record<string, string | boolean>,
) {
  const definition = z.array(intakeQuestionSchema).parse(questions);
  if (
    Object.keys(answers).some(
      (key) => !definition.some((question) => question.id === key),
    )
  )
    throw new Error("Unknown intake question.");
  return definition.map((question) => {
    const value =
      answers[question.id] ?? (question.type === "CHECKBOX" ? false : "");
    if (
      question.required &&
      (question.type === "CHECKBOX"
        ? value !== true
        : typeof value !== "string" || !value.trim())
    )
      throw new Error(`${question.label} is required.`);
    if (question.type === "CHECKBOX" && typeof value !== "boolean")
      throw new Error(`Invalid answer for ${question.label}.`);
    if (question.type !== "CHECKBOX" && typeof value !== "string")
      throw new Error(`Invalid answer for ${question.label}.`);
    if (
      question.type === "SELECT" &&
      value !== "" &&
      !question.options.includes(value as string)
    )
      throw new Error(`Choose a valid option for ${question.label}.`);
    return {
      id: question.id,
      label: question.label,
      type: question.type,
      value,
    };
  });
}

/** Calculate a calendar day's true UTC bounds, including 23/25-hour daylight-saving days. */
export function schedulingDayBounds(day: string, timezone: string) {
  dateKeySchema.parse(day);
  const next = new Date(day + "T12:00:00Z");
  next.setUTCDate(next.getUTCDate() + 1);
  return {
    start: fromZonedTime(day + "T00:00:00", timezone),
    end: fromZonedTime(next.toISOString().slice(0, 10) + "T00:00:00", timezone),
  };
}
export type SchedulingHostHours = {
  id: string;
  timezone: string;
  availabilities: Array<{
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    buffer: number;
    isActive: boolean;
  }>;
  availabilityExceptions: Array<{
    date: string;
    closed: boolean;
    windows: unknown;
  }>;
};
/** Check host-local working hours or an explicit dated override without relying on server timezone. */
export function hostWorkingWindowContains(
  host: SchedulingHostHours,
  start: Date,
  end: Date,
  duration: number,
) {
  const day = formatInTimeZone(start, host.timezone, "yyyy-MM-dd");
  if (day !== formatInTimeZone(end, host.timezone, "yyyy-MM-dd")) return false;
  const startClock = formatInTimeZone(start, host.timezone, "HH:mm"),
    endClock = formatInTimeZone(end, host.timezone, "HH:mm");
  const mins = (clock: string) =>
    Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3));
  if (mins(endClock) - mins(startClock) !== duration) return false;
  const exception = host.availabilityExceptions.find(
    (entry) => entry.date === day,
  );
  const weekday = Number(formatInTimeZone(start, host.timezone, "i")) % 7;
  const windows = exception
    ? exception.closed
      ? []
      : z.array(workingWindowSchema).parse(exception.windows)
    : host.availabilities.filter(
        (entry) => entry.isActive && entry.dayOfWeek === weekday,
      );
  return windows.some(
    (window) =>
      workingWindowSchema.safeParse(window).success &&
      window.startTime <= startClock &&
      window.endTime >= endClock,
  );
}
