import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";

export class BookingConflictError extends Error {}
/** Serialize reservations for every involved host, locking in stable order to avoid deadlocks. */
export async function withHostBookingLocks<T>(
  hostIds: string[],
  reserve: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(
    async (tx: Prisma.TransactionClient) => {
      for (const id of [...new Set(hostIds)].sort()) {
        await tx.$queryRaw`SELECT true AS locked FROM pg_advisory_xact_lock(hashtext(${`booking:${id}`}))`;
      }
      return reserve(tx);
    },
    { maxWait: 10000, timeout: 20000 },
  );
}
