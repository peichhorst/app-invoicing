import { markAccountConfirmed } from '@/services/account-confirmation';
import { notifySuperadminsOfConfirmation } from '@/lib/email';
import { NextResponse } from 'next/server';
import type {Prisma} from '@prisma/client';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/prisma';
import { createSession, sessionCookieOptions } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const { token } = (await request.json()) as { token?: string | null };
    if (!token) {
      return NextResponse.json({ error: 'Token is required' }, { status: 400 });
    }

    const user = await prisma.user.findFirst({
      where: {
        inviteToken: token,
        inviteTokenExpires: { gt: new Date() },
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'Invalid or expired token' }, { status: 400 });
    }

    const confirmed=await prisma.$transaction(async(tx:Prisma.TransactionClient)=>{
      const newlyConfirmed = await markAccountConfirmed(tx, user.id, user.email);
      const changed=await tx.user.updateMany({where:{id:user.id,email:user.email,inviteToken:token,inviteTokenExpires:{gt:new Date()}},data:{isConfirmed:true,inviteToken:null,inviteTokenExpires:null}});
      if(changed.count!==1)throw new Error("Invalid or expired token");
      await tx.session.deleteMany({where:{userId:user.id}});
      return newlyConfirmed;
    });
    if (confirmed) await notifySuperadminsOfConfirmation(user.email);
    const updated=user;

    const { token: sessionToken } = await createSession(user.id);

    revalidatePath('/dashboard/team');
    revalidatePath('/dashboard');
    revalidatePath('/dashboard/admin/users');

    const res = NextResponse.json({
      success: true,
      user: { id: updated.id, name: updated.name, email: updated.email },
    });
    res.cookies.set('session_token', sessionToken, sessionCookieOptions());
    return res;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to confirm invite';
    return NextResponse.json({ error: message }, { status: message === "Invalid or expired token" ? 400 : 500 });
  }
}
