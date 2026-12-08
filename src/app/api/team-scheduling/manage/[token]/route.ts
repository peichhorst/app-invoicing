import { after } from "next/server";
import { processSchedulingJobs } from "@/services/scheduling-jobs";
import { schedulingResponse } from "@/services/scheduling-access";
import {
  appointmentFromToken,
  publicAppointment,
  changeAppointment,
  appointmentRescheduleSlots,
} from "@/services/appointment-management";
import { enforceSchedulingRateLimit } from "@/services/scheduling-rate-limit";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  return schedulingResponse(async () => {
    const { token } = await params;
    await enforceSchedulingRateLimit(
      request,
      "manage-read",
      120,
    );
    const booking = await appointmentFromToken(token);
    const day = new URL(request.url).searchParams.get("day");
    return {
      booking: publicAppointment(booking),
      ...(day ? { slots: await appointmentRescheduleSlots(booking, day) } : {}),
    };
  });
}
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  return schedulingResponse(async () => {
    const { token } = await params;
    await enforceSchedulingRateLimit(
      request,
      "manage-change",
    );
    const result = await changeAppointment(
      await appointmentFromToken(token),
      await request.json(),
    );
    after(() => processSchedulingJobs(result.bookingId));
    return result;
  });
}
