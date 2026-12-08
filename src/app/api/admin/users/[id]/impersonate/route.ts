import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import prisma from '@/lib/prisma';
import { canImpersonate } from '@/lib/impersonation-access';
import { BACKUP_COOKIE, LEGACY_IMPERSONATING_COOKIE, SESSION_COOKIE, createSession, sessionCookieOptions, getCurrentUser } from '@/lib/auth';

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const actor = await getCurrentUser();
  if (!actor || !['OWNER', 'ADMIN', 'SUPERADMIN'].includes(actor.role)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }
  if (actor.switchBackEmail) {
    return NextResponse.json({ error: 'Switch back to your account before switching again.' }, { status: 409 });
  }
  const { id } = await context.params;
  const target = await prisma.user.findUnique({
    where: { id },
    select: { id: true, role: true, companyId: true, isConfirmed: true },
  });
  if (!target || !canImpersonate(actor, target)) {
    return NextResponse.json({ error: 'You cannot switch into this account.' }, { status: 403 });
  }

  const original = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!original) return NextResponse.json({ error: 'Sign in again.' }, { status: 401 });
  const { token } = await createSession(target.id, original);
  const res = NextResponse.json({ success: true });
  const options = sessionCookieOptions();
  res.cookies.set(BACKUP_COOKIE, original, options);
  res.cookies.set(LEGACY_IMPERSONATING_COOKIE, '', { ...options, expires: new Date(0), maxAge: 0 });
  res.cookies.set(SESSION_COOKIE, token, options);
  return res;
}
