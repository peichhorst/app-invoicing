import { after } from "next/server";
import { processSchedulingJobs } from "@/services/scheduling-jobs";
import prisma from "@/lib/prisma";
import { formatInTimeZone } from "date-fns-tz";
import {
  schedulingResponse,
  SchedulingError,
} from "@/services/scheduling-access";
import {
  eventInclude,
  eventAvailableSlots,
  type SchedulingEvent,
} from "@/services/team-availability";
import { reserveTeamAppointment } from "@/services/team-booking";
import { enforceSchedulingRateLimit } from "@/services/scheduling-rate-limit";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  return schedulingResponse(async () => {
    const { slug } = await params;
    await enforceSchedulingRateLimit(request, "public-availability", 120);
    const event = (await prisma.schedulingEventType.findUnique({
      where: { slug },
      include: eventInclude,
    })) as SchedulingEvent | null;
    if (!event?.active)
      throw new SchedulingError("Booking page not found.", 404);
    const query = new URL(request.url).searchParams;
    const day =
      query.get("day") ??
      formatInTimeZone(new Date(), event.timezone, "yyyy-MM-dd");
    const hostId = query.get("hostId") ?? undefined;
    return {
      event: {
        id: event.id,
        slug: event.slug,
        name: event.name,
        description: event.description,
        mode: event.mode,
        timezone: event.timezone,
        duration: event.duration,
        horizonDays: event.horizonDays,
        noticeMinutes: event.noticeMinutes,
        feePolicy: event.company.stripeFeeResponsibility,
        priceCents: event.priceCents,
        currency: event.currency,
        location: event.location,
        intakeQuestions: event.intakeQuestions,
        updatedAt: event.updatedAt,
        company: {
          name: event.company.name,
          logoUrl: event.company.logoUrl,
          primaryColor: event.company.primaryColor,
        },
        hosts: event.hosts.map((host) => ({
          id: host.userId,
          name: host.user.name ?? "Team member",
        })),
      },
      day,
      slots:
        event.mode === "MEMBER" && !hostId
          ? []
          : await eventAvailableSlots(event, day, hostId),
    };
  });
}
export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  return schedulingResponse(async () => {
    const { slug } = await params;
    await enforceSchedulingRateLimit(request, "public-booking");
    const result = await reserveTeamAppointment(slug, await request.json());
    after(() => processSchedulingJobs(result.bookingId));
    return result;
  }, 201);
}
