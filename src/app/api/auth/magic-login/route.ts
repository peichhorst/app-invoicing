// src/app/api/auth/magic-login/route.ts
import { markAccountConfirmed } from '@/services/account-confirmation';
import { notifySuperadminsOfConfirmation } from '@/lib/email';
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { createSession, sessionCookieOptions, SESSION_COOKIE, hashPassword } from '@/lib/auth';
import crypto from 'node:crypto';
import type {Prisma} from '@prisma/client';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');

    if (!token) {
      return NextResponse.redirect(new URL('/login?error=invalid_token', request.url));
    }

    // Find the magic link
    const magicLink = await prisma.magicLink.findUnique({
      where: { token },
    });

    if (!magicLink) {
      return NextResponse.redirect(new URL('/login?error=invalid_token', request.url));
    }

    // Check if expired
    if (magicLink.used || magicLink.expiresAt <= new Date()) {
      await prisma.magicLink.delete({ where: { token } });
      return NextResponse.redirect(new URL('/login?error=token_expired', request.url));
    }

    // Find user
    const user = await prisma.user.findUnique({
      where: { email: magicLink.email },
    });

    if (!user) {
      await prisma.magicLink.delete({ where: { token } });
      return NextResponse.redirect(new URL('/login?error=user_not_found', request.url));
    }

    // Only newly email-delivered links prove mailbox access. Admin-generated
    // links can log in confirmed users, but cannot confer confirmation.
    if(!user.isConfirmed && !token.startsWith('mail_'))return NextResponse.redirect(new URL('/verify-email',request.url));
    const password=!user.isConfirmed?await hashPassword(crypto.randomUUID()):null;
    const consumed=await prisma.$transaction(async(tx:Prisma.TransactionClient)=>{
      const claimed=await tx.magicLink.updateMany({where:{token,used:false,expiresAt:{gt:new Date()}},data:{used:true}});
      if(claimed.count!==1)return null;
      const newlyConfirmed = !user.isConfirmed && await markAccountConfirmed(tx, user.id, magicLink.email);
      if (!user.isConfirmed && !newlyConfirmed) {
        const stillVerified = await tx.user.findFirst({
          where: { id: user.id, email: magicLink.email, isConfirmed: true },
          select: { id: true },
        });
        if (!stillVerified) throw new Error('Email changed during login');
      }
      if(newlyConfirmed){
        const changed=await tx.user.updateMany({where:{id:user.id,email:magicLink.email},data:{isConfirmed:true,password:password!,inviteToken:null,inviteTokenExpires:null}});
        if(changed.count!==1)throw new Error('Email changed during login');
        await tx.session.deleteMany({where:{userId:user.id}});
      }
      return { newlyConfirmed };
    });
    if(!consumed)return NextResponse.redirect(new URL('/login?error=invalid_token',request.url));
    if (consumed.newlyConfirmed) await notifySuperadminsOfConfirmation(user.email);
    const { token: sessionToken } = await createSession(user.id);

    // Set cookie
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, sessionToken, sessionCookieOptions());

    // Redirect to dashboard
    return NextResponse.redirect(new URL('/dashboard', request.url));
  } catch (error) {
    console.error('Error processing magic link:', error);
    return NextResponse.redirect(new URL('/login?error=server_error', request.url));
  }
}
