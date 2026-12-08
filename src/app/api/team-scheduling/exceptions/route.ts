import prisma from "@/lib/prisma";
import { dateKeySchema, exceptionSchema } from "@/lib/team-scheduling";
import {
  schedulingHostAccess,
  schedulingResponse,
} from "@/services/scheduling-access";
import { withHostBookingLocks } from "@/services/booking-reservations";
export async function GET(request: Request) {
  return schedulingResponse(async () => {
    const { host } = await schedulingHostAccess(
      new URL(request.url).searchParams.get("userId"),
    );
    return {
      host,
      exceptions: await prisma.availabilityException.findMany({
        where: { userId: host.id },
        orderBy: { date: "asc" },
      }),
    };
  });
}
export async function POST(request: Request) {
  return schedulingResponse(async () => {
    const body = await request.json();
    const { host } = await schedulingHostAccess(body.userId);
    const input = exceptionSchema.parse(body);
    return withHostBookingLocks([host.id], (tx) =>
      tx.availabilityException.upsert({
        where: { userId_date: { userId: host.id, date: input.date } },
        create: { ...input, userId: host.id },
        update: input,
      }),
    );
  });
}
export async function DELETE(request: Request) {
  return schedulingResponse(async () => {
    const query = new URL(request.url).searchParams;
    const { host } = await schedulingHostAccess(query.get("userId"));
    const date = dateKeySchema.parse(query.get("date"));
    return withHostBookingLocks([host.id], (tx) =>
      tx.availabilityException.deleteMany({ where: { userId: host.id, date } }),
    );
  });
}
