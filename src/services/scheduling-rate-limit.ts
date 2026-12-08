import { createHash } from "node:crypto";
import prisma from "@/lib/prisma";
import { SchedulingError } from "@/services/scheduling-access";
/** Use a shared database counter so public booking protection works across server instances. */
export async function enforceSchedulingRateLimit(
  request: Request,
  scope: string,
  limit = 12,
) {
  const now = Date.now();
  const window = Math.floor(now / 60000);
  const address =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  const id = createHash("sha256")
    .update(`${scope}:${address}:${window}`)
    .digest("hex");
  const bucket = await prisma.rateLimitBucket.upsert({
    where: { id },
    create: { id, count: 1, expiresAt: new Date((window + 2) * 60000) },
    update: { count: { increment: 1 } },
  });
  if (bucket.count > limit)
    throw new SchedulingError(
      "Too many requests. Please try again in a minute.",
      429,
    );
}
