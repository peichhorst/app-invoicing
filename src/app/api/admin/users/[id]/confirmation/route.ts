import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { notifySuperadminsOfConfirmation } from '@/lib/email';
import prisma from '@/lib/prisma';

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const actor = await getCurrentUser();
  if (actor?.role !== 'SUPERADMIN' || !actor.isConfirmed || actor.switchBackEmail) {
    return NextResponse.json({ error: 'Sign in as a Superadmin to change confirmation.' }, { status: 403 });
  }
  const { id } = await context.params;
  if (actor.id === id) {
    return NextResponse.json({ error: 'Another Superadmin must change your confirmation.' }, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  if (typeof body?.isConfirmed !== 'boolean' || typeof body.email !== 'string') {
    return NextResponse.json({ error: 'A confirmation status and account email are required.' }, { status: 400 });
  }
  const { isConfirmed, email } = body as { isConfirmed: boolean; email: string };
  const changed = await prisma.$transaction(async (tx) => {
    const result = await tx.user.updateMany({
      where: { id, email, isConfirmed: !isConfirmed },
      data: { isConfirmed, inviteToken: null, inviteTokenExpires: null },
    });
    if (!result.count) return false;
    await tx.session.deleteMany({ where: { userId: id } });
    await tx.magicLink.deleteMany({ where: { email: { equals: email, mode: 'insensitive' } } });
    await tx.emailChangeToken.deleteMany({ where: { userId: id } });
    return true;
  });
  if (!changed) {
    const existing = await prisma.user.findUnique({ where: { id }, select: { email: true, isConfirmed: true } });
    if (existing?.email !== email || existing.isConfirmed !== isConfirmed) {
      return NextResponse.json({ error: 'This account changed. Refresh the list and try again.' }, { status: 409 });
    }
  } else if (isConfirmed) {
    await notifySuperadminsOfConfirmation(email, actor.email);
  }
  return NextResponse.json({ isConfirmed });
}
