import prisma from "@/lib/prisma";
import { z } from "zod";
import { workingWindowSchema } from "@/lib/team-scheduling";
import {
  schedulingHostAccess,
  schedulingResponse,
} from "@/services/scheduling-access";
import { withHostBookingLocks } from "@/services/booking-reservations";
const hours = z.object({
  timezone: z.string().refine((zone) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: zone });
      return true;
    } catch {
      return false;
    }
  }, "Choose a valid time zone."),
  days: z
    .array(
      z
        .object({
          dayOfWeek: z.number().int().min(0).max(6),
          isActive: z.boolean(),
          startTime: z.string(),
          endTime: z.string(),
          duration: z.number().int().min(5).max(480),
          buffer: z.number().int().min(0).max(480),
        })
        .refine(
          (day) => !day.isActive || workingWindowSchema.safeParse(day).success,
          "End time must follow start time.",
        ),
    )
    .length(7)
    .refine(
      (days) => new Set(days.map((d) => d.dayOfWeek)).size === 7,
      "Provide each day once.",
    ),
});
export async function GET(request: Request) {
  return schedulingResponse(async () => {
    const { host } = await schedulingHostAccess(
      new URL(request.url).searchParams.get("userId"),
    );
    return {
      host,
      days: await prisma.availability.findMany({
        where: { userId: host.id },
        orderBy: { dayOfWeek: "asc" },
      }),
    };
  });
}
export async function PUT(request: Request) {
  return schedulingResponse(async () => {
    const body = await request.json();
    const { host } = await schedulingHostAccess(body.userId);
    const input = hours.parse(body);
    return withHostBookingLocks([host.id], async (tx) => {
      await tx.user.update({
        where: { id: host.id },
        data: { timezone: input.timezone },
      });
      for (const day of input.days)
        await tx.availability.upsert({
          where: {
            userId_dayOfWeek: { userId: host.id, dayOfWeek: day.dayOfWeek },
          },
          create: { ...day, userId: host.id },
          update: day,
        });
      return { ok: true };
    });
  });
}
