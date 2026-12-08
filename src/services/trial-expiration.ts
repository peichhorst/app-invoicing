import prisma from "@/lib/prisma";
import {
  getTrialWindow,
  TRIAL_LENGTH_MS,
  TRIAL_GRACE_LENGTH_MS,
} from "@/lib/trial-policy";

/** Normalize expired trial metadata without archiving customers or modifying paid/manual subscriptions. */
export async function expireProTrials(
  options: { userId?: string; now?: number } = {},
) {
  const now = options.now ?? Date.now();
  const users = await prisma.user.findMany({
    where: {
      ...(options.userId ? { id: options.userId } : {}),
      planTier: { contains: "PRO_TRIAL", mode: "insensitive" },
      stripeSubscriptionId: null,
      OR: [
        { proTrialEndsAt: { lte: new Date(now - TRIAL_GRACE_LENGTH_MS) } },
        {
          proTrialEndsAt: null,
          createdAt: {
            lte: new Date(now - TRIAL_LENGTH_MS - TRIAL_GRACE_LENGTH_MS),
          },
        },
      ],
    },
    select: {
      id: true,
      planTier: true,
      proTrialEndsAt: true,
      createdAt: true,
      stripeSubscriptionId: true,
    },
    take: 200,
    orderBy: { id: "asc" },
  });
  let expired = 0;
  for (const user of users) {
    if (
      user.stripeSubscriptionId ||
      user.planTier.trim().toUpperCase() !== "PRO_TRIAL"
    )
      continue;
    const window = getTrialWindow(user, now);
    if (window.phase !== "expired" && window.phase !== "invalid") continue;
    const result = await prisma.user.updateMany({
      where: {
        id: user.id,
        planTier: user.planTier,
        proTrialEndsAt: user.proTrialEndsAt,
        stripeSubscriptionId: null,
      },
      data: {
        planTier: "FREE",
        proTrialEndsAt: window.trialEndsAt,
        proTrialReminderSent: false,
      },
    });
    expired += result.count;
  }
  return { scanned: users.length, expired };
}
