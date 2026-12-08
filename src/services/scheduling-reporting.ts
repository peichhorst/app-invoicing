import prisma from "@/lib/prisma";
import { schedulingActor, SchedulingError } from "@/services/scheduling-access";
import { z } from "zod";

/** Scope appointments and reports to this workspace and a member's own reservations. */
export async function schedulingBookingScope() {
  const { actor, companyId, manager } = await schedulingActor();
  return {
    actor,
    companyId,
    manager,
    where: {
      user: { companyId },
      ...(!manager
        ? {
            OR: [
              { userId: actor.id },
              { participants: { some: { userId: actor.id } } },
            ],
          }
        : {}),
    },
  };
}
/** Report unique appointments and collected invoice revenue, counting collective appointments once. */
export async function schedulingReport(request: Request) {
  const { where } = await schedulingBookingScope();
  const query = new URL(request.url).searchParams;
  const date = z.string().datetime({ offset: true });
  const end = query.get("to")
    ? new Date(date.parse(query.get("to")))
    : new Date(Date.now() + 86400000);
  const start = query.get("from")
    ? new Date(date.parse(query.get("from")))
    : new Date(end.getTime() - 90 * 86400000);
  if (end <= start || end.getTime() - start.getTime() > 366 * 86400000)
    throw new SchedulingError("Choose a reporting range up to one year.");
  const bookings = await prisma.booking.findMany({
    where: { ...where, startTime: { gte: start, lt: end } },
    include: {
      participants: { include: { user: { select: { id: true, name: true } } } },
      user: { select: { id: true, name: true } },
      invoice: { select: { status: true, amountPaid: true } },
    },
  });
  const totals = {
    appointments: bookings.length,
    confirmed: 0,
    completed: 0,
    cancelled: 0,
    noShow: 0,
    pendingPayment: 0,
    paymentReview: 0,
    collected: 0,
  };
  const hosts = new Map<
    string,
    {
      id: string;
      name: string;
      appointments: number;
      completed: number;
      cancelled: number;
      noShow: number;
      minutes: number;
    }
  >();
  for (const booking of bookings) {
    if (booking.status === "CONFIRMED") totals.confirmed++;
    if (booking.status === "COMPLETED") totals.completed++;
    if (["CANCELLED", "CANCELED", "PAYMENT_EXPIRED"].includes(booking.status))
      totals.cancelled++;
    if (booking.status === "NO_SHOW") totals.noShow++;
    if (booking.status === "PAYMENT_PENDING") totals.pendingPayment++;
    if (booking.status === "PAYMENT_REVIEW") totals.paymentReview++;
    totals.collected += Math.max(0, Number(booking.invoice?.amountPaid ?? 0));
    const participants = booking.participants.length
      ? booking.participants.map((p) => p.user)
      : [booking.user];
    for (const host of participants) {
      const row = hosts.get(host.id) ?? {
        id: host.id,
        name: host.name ?? "Team member",
        appointments: 0,
        completed: 0,
        cancelled: 0,
        noShow: 0,
        minutes: 0,
      };
      row.appointments++;
      if (booking.status === "COMPLETED") {
        row.completed++;
        row.minutes +=
          (booking.endTime.getTime() - booking.startTime.getTime()) / 60000;
      }
      if (["CANCELLED", "CANCELED", "PAYMENT_EXPIRED"].includes(booking.status))
        row.cancelled++;
      if (booking.status === "NO_SHOW") row.noShow++;
      hosts.set(host.id, row);
    }
  }
  return {
    from: start,
    to: end,
    totals,
    hosts: [...hosts.values()].sort((a, b) => b.appointments - a.appointments),
    completionRate: totals.appointments
      ? Math.round((totals.completed / totals.appointments) * 100)
      : 0,
  };
}
