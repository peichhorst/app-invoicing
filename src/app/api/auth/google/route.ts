import { markAccountConfirmed } from '@/services/account-confirmation';
import { notifySuperadminsOfConfirmation } from '@/lib/email';
import crypto from "crypto";
import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { createSession, hashPassword, sessionCookieOptions } from "@/lib/auth";
import { TRIAL_LENGTH_MS } from "@/lib/plan";
import { sendRegistrationAlert } from "@/lib/email";
import {allowAuthRequest,requestEmailVerification} from "@/services/email-verification";
import { Role } from "@prisma/client";

const GOOGLE_TOKENINFO_URL = "https://oauth2.googleapis.com/tokeninfo";

type GooglePayload = {
  idToken?: string;
};

type GoogleTokenInfo = {
  aud?: string;
  exp?: string;
  email?: string;
  email_verified?: string | boolean;
  name?: string;
  picture?: string;
  sub?: string;
  iss?: string;
  hd?: string;
};

function hasVerifiedEmail(info: GoogleTokenInfo) {
  return !!info.email && (info.email_verified === "true" || info.email_verified === "1" || info.email_verified === true);
}

async function createGoogleUser(email: string, name?: string) {
  const defaultName = name?.trim() || "";
  const hashedPassword = await hashPassword(crypto.randomUUID());
  const trialEndsAt = new Date(Date.now() + TRIAL_LENGTH_MS);

  const user = await prisma.user.create({
    data: {
      name: defaultName,
      email,
      password: hashedPassword,
      planTier: "PRO_TRIAL",
      role: Role.OWNER,
      proTrialEndsAt: trialEndsAt,
      proTrialReminderSent: false,
      isConfirmed: false,
    },
  });

  const company = await prisma.company.create({
    data: {
      name: user.companyName?.trim() || "",
      ownerId: user.id,
      users: { connect: { id: user.id } },
    },
  });

  await prisma.user.update({
    where: { id: user.id },
    data: { companyId: company.id },
  });

  return user;
}

export async function POST(request: Request) {
  try {
    const { idToken } = (await request.json()) as GooglePayload;

    if (!idToken || typeof idToken!=="string" || idToken.length>10000) {
      return new Response("Google sign-in request is missing required credentials.", {
        status: 400,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }

    const clientId=process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if(!clientId)return NextResponse.json({error:'Google sign-in is temporarily unavailable.'},{status:503});
    if(!await allowAuthRequest(request,'google'))return NextResponse.json({error:'Too many attempts.'},{status:429});
    const params = new URLSearchParams({ id_token: idToken });
    const tokenResponse = await fetch(`${GOOGLE_TOKENINFO_URL}?${params}`);

    if (!tokenResponse.ok) {
      const providerError = await tokenResponse.text();
      console.error("Google token verification failed", providerError);
      return new Response("Google sign-in failed. Please try again.", {
        status: 400,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }

    const tokenInfo = (await tokenResponse.json()) as GoogleTokenInfo;

    if(tokenInfo.aud!==clientId || !['accounts.google.com','https://accounts.google.com'].includes(tokenInfo.iss||'') || !tokenInfo.sub || !Number.isFinite(Number(tokenInfo.exp)) || Number(tokenInfo.exp)*1000<=Date.now())return NextResponse.json({error:'Invalid Google credentials.'},{status:401});
    if (!hasVerifiedEmail(tokenInfo)) {
      return new Response("Google account must have a verified email.", {
        status: 400,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }

    const email = (tokenInfo.email as string).trim().toLowerCase();
    const name = tokenInfo.name;

    let user = await prisma.user.findFirst({ where: { email: {equals:email,mode:"insensitive"} } });
    let registered = false;

    if (!user) {
      user = await createGoogleUser(email, name);
      registered = true;
      try {
        await sendRegistrationAlert(user.email);
      } catch (error) {
        console.error("Google registration alert failed", error);
      }
    }

    // Google is authoritative for Gmail and verified hosted Workspace domains.
    // Other Google-account emails require a fresh mailbox challenge.
    if(!email.endsWith('@gmail.com') && !tokenInfo.hd){
      if(!await allowAuthRequest(request,'verification-email',email))return NextResponse.json({error:'Too many requests.'},{status:429});
      await requestEmailVerification(email,true);
      return NextResponse.json({success:true,requiresEmailVerification:true},{status:202});
    }
    if (!user.isConfirmed) {
      const account = user;
      const password = await hashPassword(crypto.randomUUID());
      const confirmed = await prisma.$transaction(async (tx) => {
        if (!await markAccountConfirmed(tx, account.id, account.email)) return false;
        await tx.user.update({ where: { id: account.id }, data: { password, inviteToken: null, inviteTokenExpires: null } });
        await tx.session.deleteMany({ where: { userId: account.id } });
        return true;
      });
      if (confirmed) await notifySuperadminsOfConfirmation(account.email);
      else if (!await prisma.user.findFirst({ where: { id: account.id, email: account.email, isConfirmed: true } })) {
        return NextResponse.json({ error: "Account changed. Please sign in again." }, { status: 409 });
      }
    }
    const { token } = await createSession(user.id);
    const res = NextResponse.json({ success: true, registered });
    res.cookies.set("session_token", token, sessionCookieOptions());
    return res;
  } catch (error: unknown) {
    console.error("Google auth failed", error);
    return new Response("Google authentication failed. Please try again.", {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
