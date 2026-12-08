import prisma from "@/lib/prisma";
import { schedulingResponse } from "@/services/scheduling-access";
import { schedulingBookingScope } from "@/services/scheduling-reporting";
export async function GET() {
  return schedulingResponse(async () => {
    const { where } = await schedulingBookingScope();
    return prisma.booking.findMany({
      where,
      orderBy: { startTime: "desc" },
      take: 200,
      select: {
        id: true,
        eventTypeId: true,
        clientName: true,
        clientEmail: true,
        startTime: true,
        endTime: true,
        status: true,
        updatedAt: true,
        priceCents: true,
        intakeAnswers: true,
        googleSyncError: true,
        invoiceId: true,
        eventType: { select: { name: true, timezone: true } },
        participants: { select: { user: { select: { name: true } } } },
        notifications: {
          where: { status: "FAILED" },
          select: { id: true, kind: true, error: true },
        },
      },
    });
  });
}
