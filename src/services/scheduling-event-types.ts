import prisma from "@/lib/prisma";
import { randomBytes } from "node:crypto";
import { eventTypeSchema } from "@/lib/team-scheduling";
import { schedulingActor, SchedulingError } from "@/services/scheduling-access";
import { withHostBookingLocks } from "@/services/booking-reservations";

/** List event types and selectable workspace hosts without exposing calendar credentials. */
export async function listSchedulingEventTypes() {
  const { actor, companyId, manager } = await schedulingActor();
  const [events, hosts] = await Promise.all([
    prisma.schedulingEventType.findMany({
      where: { companyId, ...(!manager ? { ownerId: actor.id } : {}) },
      include: { hosts: { select: { userId: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.user.findMany({
      where: { companyId, ...(!manager ? { id: actor.id } : {}) },
      select: { id: true, name: true, email: true, timezone: true },
      orderBy: { name: "asc" },
    }),
  ]);
  return { events, hosts, manager, timezone: actor.timezone };
}
/** Create or edit one tenant-scoped booking page, preserving assignment history for retained hosts. */
export async function saveSchedulingEventType(raw: unknown, id?: string) {
  const input = eventTypeSchema.parse(raw);
  const { actor, companyId, manager } = await schedulingActor();
  if (
    !manager &&
    (input.mode !== "INDIVIDUAL" ||
      input.hostIds.some((hostId) => hostId !== actor.id))
  )
    throw new SchedulingError(
      "Only workspace managers can configure team booking pages.",
      403,
    );
  if (input.active && input.priceCents > 0) {
    const company = await prisma.company.findUnique({
      where: { id: companyId },
      select: {
        stripeAccountId: true,
        stripePublishableKey: true,
        stripePaymentMethodCard: true,
      },
    });
    if (
      !company?.stripeAccountId ||
      !company.stripePublishableKey ||
      !company.stripePaymentMethodCard
    )
      throw new SchedulingError(
        "Connect Stripe and enable card payments before publishing a paid booking page.",
      );
  }
  const existing = id
    ? await prisma.schedulingEventType.findFirst({
        where: { id, companyId, ...(!manager ? { ownerId: actor.id } : {}) },
        include: { hosts: true },
      })
    : null;
  if (id && !existing)
    throw new SchedulingError("Booking page not found.", 404);
  const hosts = await prisma.user.findMany({
    where: { id: { in: input.hostIds }, companyId },
    select: { id: true },
  });
  if (hosts.length !== input.hostIds.length)
    throw new SchedulingError("All hosts must belong to this workspace.", 403);
  const base =
    input.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "booking";
  const slug =
    input.slug ??
    existing?.slug ??
    `${base.slice(0, 80)}-${randomBytes(4).toString("hex")}`;
  const clash = await prisma.schedulingEventType.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (clash && clash.id !== id)
    throw new SchedulingError("This booking link is already in use.", 409);
  const { hostIds, ...data } = input;
  return withHostBookingLocks(
    [
      ...hostIds,
      ...(existing?.hosts.map((host: { userId: string }) => host.userId) ?? []),
    ],
    async (tx) => {
      if (existing) {
        await tx.schedulingEventType.update({
          where: { id: existing.id },
          data: { ...data, slug },
        });
        await tx.schedulingHost.deleteMany({
          where: { eventTypeId: existing.id, userId: { notIn: hostIds } },
        });
        for (const userId of hostIds)
          await tx.schedulingHost.upsert({
            where: { eventTypeId_userId: { eventTypeId: existing.id, userId } },
            create: { eventTypeId: existing.id, userId },
            update: {},
          });
        return tx.schedulingEventType.findUnique({
          where: { id: existing.id },
          include: { hosts: { select: { userId: true } } },
        });
      }
      return tx.schedulingEventType.create({
        data: {
          ...data,
          slug,
          companyId,
          ownerId: actor.id,
          hosts: { create: hostIds.map((userId) => ({ userId })) },
        },
        include: { hosts: { select: { userId: true } } },
      });
    },
  );
}
