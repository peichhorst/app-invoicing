import { formatInTimeZone } from 'date-fns-tz';
import { z } from 'zod';
const clock = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, 'Use a valid time in HH:mm format.');
const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
export const availabilityEntrySchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6), startTime: clock, endTime: clock,
  duration: z.number().int().min(5).max(480), buffer: z.number().int().min(0).max(480), isActive: z.boolean(),
}).refine(value => minutes(value.endTime) > minutes(value.startTime), { message: 'Working hours must end after they start.' });
export const bookingRequestSchema = z.object({
  clientName: z.string().trim().min(1).max(200), clientEmail: z.string().trim().email().max(254),
  clientPhone: z.string().trim().max(50).optional(), notes: z.string().trim().max(5000).optional(), source: z.string().trim().max(200).optional(),
  startTime: z.string().datetime({ offset: true }), endTime: z.string().datetime({ offset: true }),
});

/** Validate the full host-local calendar date, exact duration, future horizon and slot grid. */
export function validateBookingWindow(input: { start: Date; end: Date; timeZone: string; availability: z.infer<typeof availabilityEntrySchema>; now?: Date }) {
  const { start, end, timeZone } = input;
  const config = availabilityEntrySchema.parse(input.availability);
  const now = input.now ?? new Date();
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || start <= now || end <= start) throw new Error('Choose a valid future appointment time.');
  if (start.getTime() > now.getTime() + 180 * 86400000) throw new Error('Choose an appointment within the next 180 days.');
  if (start.getTime() % 60000 || end.getTime() % 60000) throw new Error('Appointment times must align to whole minutes.');
  if (formatInTimeZone(start, timeZone, 'yyyy-MM-dd') !== formatInTimeZone(end, timeZone, 'yyyy-MM-dd')) throw new Error('Appointments cannot span multiple days.');
  const weekdays: Record<string, number> = { Sun:0, Mon:1, Tue:2, Wed:3, Thu:4, Fri:5, Sat:6 };
  if (weekdays[formatInTimeZone(start, timeZone, 'EEE')] !== config.dayOfWeek || !config.isActive) throw new Error('No availability for the requested day.');
  const localStart = minutes(formatInTimeZone(start, timeZone, 'HH:mm'));
  const localEnd = minutes(formatInTimeZone(end, timeZone, 'HH:mm'));
  if (localStart < minutes(config.startTime) || localEnd > minutes(config.endTime)) throw new Error('Requested slot falls outside working hours.');
  if (end.getTime() - start.getTime() !== config.duration * 60000 || localEnd - localStart !== config.duration || (localStart - minutes(config.startTime)) % (config.duration + config.buffer) !== 0) throw new Error('Requested slot does not match the configured duration and buffer.');
}

/** Resolve the host-local weekday using an IANA zone, independent of server timezone. */
export function hostBookingWeekday(date: Date, timeZone: string): number {
  return ({ Sun:0, Mon:1, Tue:2, Wed:3, Thu:4, Fri:5, Sat:6 } as Record<string, number>)[formatInTimeZone(date, timeZone, 'EEE')];
}
