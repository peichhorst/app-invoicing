import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { canManageHostBookings } from "@/lib/scheduling-permissions";

export class SchedulingError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
/** Resolve a signed-in workspace actor; private scheduling endpoints never accept an arbitrary tenant. */
export async function schedulingActor() {
  const actor = await getCurrentUser();
  if (!actor) throw new SchedulingError("Unauthorized", 401);
  const companyId = actor.companyId ?? actor.company?.id;
  if (!companyId) throw new SchedulingError("A workspace is required.", 403);
  return {
    actor,
    companyId,
    manager: ["OWNER", "ADMIN", "SUPERADMIN"].includes(actor.role),
  };
}
/** Authorize personal or same-workspace host configuration. */
export async function schedulingHostAccess(userId?: string | null) {
  const { actor, companyId, manager } = await schedulingActor();
  const id = userId || actor.id;
  const host = await prisma.user.findUnique({
    where: { id },
    select: { id: true, companyId: true, timezone: true, name: true },
  });
  if (!host || !canManageHostBookings(actor, host))
    throw new SchedulingError("Forbidden", 403);
  return { actor, companyId, manager, host };
}
/** Return stable public errors without exposing provider credentials or database diagnostics. */
export async function schedulingResponse(
  work: () => Promise<unknown>,
  status = 200,
) {
  try {
    return NextResponse.json(await work(), {
      status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof SyntaxError)
      return NextResponse.json(
        { error: "Invalid JSON request." },
        { status: 400 },
      );
    if (error instanceof SchedulingError)
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    if (error instanceof ZodError)
      return NextResponse.json(
        { error: error.issues[0]?.message ?? "Invalid scheduling input." },
        { status: 400 },
      );
    console.error(
      "Scheduling request failed",
      error instanceof Error ? error.message : "Unknown error",
    );
    return NextResponse.json(
      { error: "Scheduling is temporarily unavailable. Please try again." },
      { status: 503 },
    );
  }
}
