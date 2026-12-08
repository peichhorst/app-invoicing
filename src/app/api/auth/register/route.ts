// src/app/api/auth/register/route.ts
import { NextResponse } from 'next/server';
import { hashPassword } from '@/lib/auth';
import { TRIAL_LENGTH_MS } from '@/lib/plan';
import { sendRegistrationAlert } from '@/lib/email';
import prisma from '@/lib/prisma';
import {allowAuthRequest, requestEmailVerification} from '@/services/email-verification';

type RegisterPayload = {
  email?: string;
  password?: string;
};

type PrismaCandidate = {
  __databaseUnavailable?: boolean;
  __databaseUnavailableReason?: string;
  user?: {
    findUnique?: unknown;
    create?: unknown;
  };
  company?: {
    create?: unknown;
  };
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as RegisterPayload;
    const rawEmail = typeof body.email === 'string' ? body.email : '';
    const email = rawEmail.trim().toLowerCase();
    const password = body.password;

    if (!email || !password) {
      return new Response('Email and password are required.', {
        status: 400,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }

    if(typeof password!=='string' || password.length<8 || password.length>256 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return NextResponse.json({error:'Enter a valid email and a password of at least 8 characters.'},{status:400});
    if(!await allowAuthRequest(request,'register',email))return NextResponse.json({error:'Too many requests. Please try again later.'},{status:429});
    const prismaCandidate = prisma as PrismaCandidate | null;
    
    // Check if the Prisma client actually has the methods we need before attempting database operations
    if (
      !prismaCandidate ||
      prismaCandidate.__databaseUnavailable ||
      typeof prismaCandidate.user?.findUnique !== 'function' ||
      typeof prismaCandidate.user?.create !== 'function' ||
      typeof prismaCandidate.company?.create !== 'function'
    ) {
      // Log detailed error information for debugging
      console.error('Prisma client initialization failed:', {
        prismaExists: !!prismaCandidate,
        databaseUnavailable: !!prismaCandidate?.__databaseUnavailable,
        databaseUnavailableReason: prismaCandidate?.__databaseUnavailableReason ?? null,
        userMethodsExist: !!prismaCandidate?.user,
        findUniqueMethodExists: typeof prismaCandidate?.user?.findUnique === 'function',
        createMethodExists: typeof prismaCandidate?.user?.create === 'function',
        companyCreateMethodExists: typeof prismaCandidate?.company?.create === 'function',
        databaseUrlSet: !!process.env.DATABASE_URL,
        nodeEnv: process.env.NODE_ENV,
        error: 'Prisma client methods not available'
      });
      
      return new Response('Database unavailable. Please try again shortly.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }

    // If we have a working Prisma client, perform the actual registration
    const existing = await prisma.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
      select: { id: true },
    });
    if (existing) {
      return new Response('Email already registered.', {
        status: 409,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }

    const hashed = await hashPassword(password);
    const trialEndsAt = new Date(Date.now() + TRIAL_LENGTH_MS);

    const user = await prisma.user.create({
      data: {
        name: '',
        email,
        password: hashed,
        planTier: 'PRO_TRIAL',
        role: 'OWNER',  // Use string literal instead of Role.OWNER to avoid import issues
        proTrialEndsAt: trialEndsAt,
        proTrialReminderSent: false,
      },
    });

    const company = await prisma.company.create({
      data: {
        ownerId: user.id,
        name: '',
      },
    });

    // Update the user with the company ID
    await prisma.user.update({
      where: { id: user.id },
      data: { companyId: company.id },
    });

    try {
      await sendRegistrationAlert(user.email);
    } catch (error) {
      console.error('Registration alert failed', error);
    }
    try {await requestEmailVerification(user.email);}catch{return NextResponse.json({error:'Your account was created, but the verification email could not be sent. Request a new link.',requiresEmailVerification:true},{status:503});}
    return NextResponse.json({success:true,requiresEmailVerification:true},{status:202});
  } catch (error: unknown) {
    console.error('Registration failed', error);
    
    return new Response('Registration failed. Please try again.', {
      status: 500,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
}
