import { markAccountConfirmed } from '@/services/account-confirmation';
import { notifySuperadminsOfConfirmation } from '@/lib/email';
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { createSession, sessionCookieOptions } from '@/lib/auth';
import { sendEmailChangedNotification } from '@/lib/email';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  if (!token) {
    return NextResponse.redirect(new URL('/settings/email?error=invalid', request.url));
  }

  const tokenRecord = await prisma.emailChangeToken.findUnique({
    where: { token },
    include: { user: true },
  });

  if (!tokenRecord) {
    return NextResponse.redirect(new URL('/settings/email?error=invalid', request.url));
  }

  if (tokenRecord.expiresAt.getTime() < Date.now()) {
    await prisma.emailChangeToken.delete({ where: { id: tokenRecord.id } });
    return NextResponse.redirect(new URL('/settings/email?error=expired', request.url));
  }

  const oldEmail = tokenRecord.user.email;

  try {
    const newlyConfirmed = await prisma.$transaction(async (tx) => {
      await tx.emailChangeToken.delete({ where: { id: tokenRecord.id } });
      const confirmed = await markAccountConfirmed(tx, tokenRecord.userId, oldEmail);
      await tx.user.update({
        where: { id: tokenRecord.userId, email: oldEmail },
        data: { email: tokenRecord.newEmail, isConfirmed: true, inviteToken: null, inviteTokenExpires: null },
      });
      return confirmed;
    });
    if (newlyConfirmed) await notifySuperadminsOfConfirmation(tokenRecord.newEmail);

    try {
      await sendEmailChangedNotification(oldEmail, tokenRecord.newEmail);
    } catch (emailError) {
      console.error('Failed to notify old email:', emailError);
    }

    const session = await createSession(tokenRecord.userId);
    const response = NextResponse.redirect(new URL('/dashboard/profile?emailChanged=1', request.url));
    response.cookies.set('session_token', session.token, sessionCookieOptions());
    return response;
  } catch (error) {
    console.error('Email change verification failed:', error);
    return NextResponse.redirect(new URL('/settings/email?error=failed', request.url));
  }
}
