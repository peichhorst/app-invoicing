import { after } from "next/server";
import prisma from "@/lib/prisma";
import { z } from "zod";
import {
  schedulingResponse,
  SchedulingError,
} from "@/services/scheduling-access";
import { schedulingBookingScope } from "@/services/scheduling-reporting";
import { bookingInclude } from "@/services/team-booking";
import { changeAppointment, appointmentRescheduleSlots } from "@/services/appointment-management";
import { processSchedulingJobs } from "@/services/scheduling-jobs";
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return schedulingResponse(async () => {
    const { id } = await params;
    const { where } = await schedulingBookingScope();
    const booking = await prisma.booking.findFirst({
      where: { ...where, id },
      include: bookingInclude,
    });
    if (!booking) throw new SchedulingError("Appointment not found.", 404);
    const body = await request.json();
    if (body.action === "COMPLETE" || body.action === "NO_SHOW") {
      const version = z.string().datetime({ offset: true }).parse(body.version);
      if (
        booking.startTime > new Date() ||
        !["CONFIRMED", "COMPLETED", "NO_SHOW"].includes(booking.status)
      )
        throw new SchedulingError(
          "Attendance can be recorded after a confirmed appointment starts.",
          409,
        );
      const updated = await prisma.booking.updateMany({
        where: {
          id,
          updatedAt: new Date(version),
          status: { in: ["CONFIRMED", "COMPLETED", "NO_SHOW"] },
        },
        data: { status: body.action === "COMPLETE" ? "COMPLETED" : "NO_SHOW" },
      });
      if (!updated.count)
        throw new SchedulingError("Appointment changed. Refresh first.", 409);
      return { ok: true };
    }
    if (body.action === "RETRY") {
      // Email delivery may already have succeeded before its final lease expired; do not blindly resend it.
      await prisma.bookingNotification.updateMany({
        where: {
          bookingId: id,
          status: "FAILED",
          kind: { in: ["CALENDAR_SYNC", "PAYMENT_CONFIRM"] },
        },
        data: {
          status: "PENDING",
          attempts: 0,
          dueAt: new Date(),
          error: null,
        },
      });
      after(() => processSchedulingJobs(id));
      return { ok: true };
    }
    if (!booking.eventTypeId)
      throw new SchedulingError(
        "Manage this older appointment from the appointments list.",
        409,
      );
    const result = await changeAppointment(booking, body);
    after(() => processSchedulingJobs(id));
    return result;
  });
}

/** Staff can choose a new time while preserving every assigned meeting host. */
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){return schedulingResponse(async()=>{const {id}=await params;const {where}=await schedulingBookingScope();const booking=await prisma.booking.findFirst({where:{...where,id},include:bookingInclude});if(!booking)throw new SchedulingError('Appointment not found.',404);const day=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).parse(new URL(request.url).searchParams.get('day'));return {slots:await appointmentRescheduleSlots(booking,day)};});}
