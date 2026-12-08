import { getCurrentUser } from "@/lib/auth";
import { stripeConnect } from "@/lib/stripe-connect";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || currentUser.isConfirmed !== true) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const userId = typeof body.userId === "string" ? body.userId : null;
    const email = typeof body.email === "string" ? body.email : null;
    const country = typeof body.country === "string" ? body.country : "US";

    if (!userId || !email) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    if (userId !== currentUser.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const user = await prisma.user.findUnique({ where: { id: currentUser.id } });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    let accountId = user.stripeAccountId;

    if (!accountId) {
      const account = await stripeConnect.accounts.create({
        type: "express",
        country,
        email: user.email,
        capabilities: {
          card_payments: { requested: true },
          transfers: { requested: true },
        },
      });

      accountId = account.id;
      await prisma.user.update({
        where: { id: userId },
        data: {
          stripeAccountId: accountId,
          stripeCustomerId: accountId,
        },
      });
    }

    const loginLink = await stripeConnect.accounts.createLoginLink(accountId);

    return NextResponse.json({ onboardingUrl: loginLink.url });
  } catch (error: unknown) {
    console.error("could not onboard user:", error);
    return NextResponse.json({ error: "Unable to start Stripe onboarding." }, { status: 500 });
  }
}
