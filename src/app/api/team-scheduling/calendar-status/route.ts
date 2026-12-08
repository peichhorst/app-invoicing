import { after } from "next/server";
import prisma from "@/lib/prisma";
import {
  schedulingHostAccess,
  schedulingResponse,
} from "@/services/scheduling-access";
import { syncGoogleCalendarUser } from "@/services/google-calendar-sync";
import { processSchedulingJobs } from "@/services/scheduling-jobs";
export async function GET(request: Request) {
  return schedulingResponse(async () => {
    const { host } = await schedulingHostAccess(
      new URL(request.url).searchParams.get("userId"),
    );
    return prisma.user.findUnique({
      where: { id: host.id },
      select: {
        googleCalendarConnected: true,
        googleCalendarEmail: true,
        googleLastSyncedAt: true,
        googleSyncError: true,
        googleWatchExpiration: true,
      },
    });
  });
}
export async function POST(request: Request) {
  return schedulingResponse(async () => {
    const body = await request.json();
    const { host } = await schedulingHostAccess(body.userId);
    await prisma.user.update({
      where: { id: host.id },
      data: { googleSyncRequestedAt: new Date() },
    });
    after(async () => {
      try {
        await syncGoogleCalendarUser(host.id);
        await processSchedulingJobs();
      } catch {
        console.error("Calendar retry remains queued.");
      }
    });
    return { ok: true };
  });
}
