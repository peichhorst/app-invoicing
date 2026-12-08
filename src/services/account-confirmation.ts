import type { Prisma } from "@prisma/client";

/** Claim the transition inside the same transaction as the proof or invitation. */
export async function markAccountConfirmed(tx: Prisma.TransactionClient, id: string, email: string) {
  const result = await tx.user.updateMany({
    where: { id, email, isConfirmed: false },
    data: { isConfirmed: true },
  });
  return result.count === 1;
}
