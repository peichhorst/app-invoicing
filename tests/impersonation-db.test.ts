import { randomUUID } from 'node:crypto';
import { config } from 'dotenv';
import { beforeAll, afterAll, describe, it, expect, vi } from 'vitest';
import { NextRequest, type NextResponse } from 'next/server';

const notified = vi.hoisted(() => vi.fn());
vi.mock('@/lib/email', () => ({ notifySuperadminsOfConfirmation: notified }));
const jar = vi.hoisted(() => new Map<string, string>());
vi.mock('next/headers', () => ({ cookies: async () => ({
  get: (name: string) => jar.has(name) ? { value: jar.get(name) } : undefined,
}) }));
vi.mock('@/lib/stripe-connect', () => ({ stripeConnect: {} }));

describe.runIf(process.env.RUN_CONFIRMATION_DB_TESTS === '1')('support session lifecycle in local PostgreSQL', () => {
  let db: typeof import('@/lib/prisma')['default'];
  let auth: typeof import('@/lib/auth');
  let start: typeof import('@/app/api/admin/users/[id]/impersonate/route')['POST'];
  let restore: typeof import('@/app/api/auth/impersonate/switch-back/route')['POST'];
  const ids: string[] = [];
  const ownerEmail = `support-${randomUUID()}@example.invalid`;
  const apply = (res: NextResponse) => {
    for (const cookie of res.cookies.getAll()) {
      if (cookie.maxAge === 0) jar.delete(cookie.name);
      else jar.set(cookie.name, cookie.value);
    }
  };
  const request = new NextRequest('https://example.invalid/test', { method: 'POST' });
  const switchTo = (id: string) => start(request, { params: Promise.resolve({ id }) });

  beforeAll(async () => {
    config({ path: '.env.local', quiet: true });
    const url = new URL(process.env.DATABASE_URL || '');
    if (!['localhost', '127.0.0.1'].includes(url.hostname) || url.port !== '5433') throw new Error('Local fixture database required');
    db = (await import('@/lib/prisma')).default;
    auth = await import('@/lib/auth');
    start = (await import('@/app/api/admin/users/[id]/impersonate/route')).POST;
    restore = (await import('@/app/api/auth/impersonate/switch-back/route')).POST;
    for (const [role, isConfirmed] of [['SUPERADMIN', true], ['SUPERADMIN', true], ['USER', false]] as const) {
      const user = await db.user.create({ data: {
        role, isConfirmed, email: ids.length ? `${randomUUID()}@example.invalid` : ownerEmail,
        name: 'Fixture', password: 'no-password', planTier: 'FREE',
      } });
      ids.push(user.id);
    }
  });
  afterAll(async () => {
    if (ids.length) await db.user.deleteMany({ where: { id: { in: ids } } });
    await db?.$disconnect();
  });

  it.each([1, 2])('opens target %i and switches back to the original admin', async index => {
    jar.clear();
    const original = await auth.createSession(ids[0]);
    jar.set(auth.SESSION_COOKIE, original.token);
    expect((await auth.getCurrentUser())?.switchBackEmail).toBeUndefined();
    const res = await switchTo(ids[index]);
    expect(res.status).toBe(200);
    expect(res.cookies.get(auth.BACKUP_COOKIE)?.httpOnly).toBe(true);
    apply(res);
    const supportToken = jar.get(auth.SESSION_COOKIE)!;
    expect(await auth.getCurrentUser()).toMatchObject({ id: ids[index], switchBackEmail: ownerEmail, isConfirmed: index === 1 });
    if (index === 1) expect((await switchTo(ids[2])).status).toBe(409);
    else {
      const { POST } = await import('@/app/api/users/onboard/route');
      expect((await POST(request)).status).toBe(401);
      const accountLink = await import('@/app/api/payments/account-link/route');
      const dashboardLink = await import('@/app/api/payments/dashboard-link/route');
      expect((await accountLink.POST(request)).status).toBe(401);
      expect((await dashboardLink.POST()).status).toBe(401);
      expect((await db.user.findUniqueOrThrow({ where: { id: ids[index] } })).isConfirmed).toBe(false);
    }
    jar.delete(auth.BACKUP_COOKIE);
    expect(await auth.getCurrentUser()).toBeNull();
    expect((await restore()).status).toBe(401);
    jar.set(auth.BACKUP_COOKIE, original.token);
    const back = await restore();
    expect(back.status).toBe(200);
    apply(back);
    expect(await auth.getCurrentUser()).toMatchObject({ id: ids[0], role: 'SUPERADMIN' });
    expect(jar.has(auth.BACKUP_COOKIE)).toBe(false);
    expect(await db.session.count({ where: { token: supportToken } })).toBe(0);
  });
  it('revoking the original session cuts off the support session', async () => {
    jar.clear();
    const original = await auth.createSession(ids[0]);
    jar.set(auth.SESSION_COOKIE, original.token);
    apply(await switchTo(ids[1]));
    await auth.destroySession(original.token);
    expect(await auth.getCurrentUser()).toBeNull();
    expect((await restore()).status).toBe(401);
  });
  it('allows a direct Superadmin to edit confirmation and member role independently', async () => {
    const { PATCH } = await import('@/app/api/admin/users/[id]/confirmation/route');
    const { PATCH: editRole } = await import('@/app/api/admin/users/[id]/route');
    const target = await db.user.findUniqueOrThrow({ where: { id: ids[2] } });
    const requestChange = (isConfirmed: boolean, id = target.id, email = target.email) => PATCH(
      new Request('https://example.invalid/confirmation', { method: 'PATCH', body: JSON.stringify({ isConfirmed, email }) }),
      { params: Promise.resolve({ id }) },
    );
    jar.clear();
    jar.set(auth.SESSION_COOKIE, (await auth.createSession(ids[0])).token);
    expect((await requestChange(false, ids[0], ownerEmail)).status).toBe(403);
    expect((await requestChange(true, target.id, 'stale@example.invalid')).status).toBe(409);
    apply(await switchTo(ids[1]));
    expect((await requestChange(true)).status).toBe(403);
    apply(await restore());
    expect((await requestChange(true)).status).toBe(200);
    expect((await requestChange(true)).status).toBe(200);
    expect(notified).toHaveBeenCalledTimes(1);
    expect(notified).toHaveBeenCalledWith(target.email, ownerEmail);
    expect((await editRole(new Request(`https://example.invalid/api/admin/users/${target.id}`, {
      method: 'PATCH', body: JSON.stringify({ role: 'ADMIN' }),
    }))).status).toBe(200);
    const memberSession = await auth.createSession(target.id);
    const managerSession = jar.get(auth.SESSION_COOKIE)!;
    jar.set(auth.SESSION_COOKIE, memberSession.token);
    expect((await requestChange(false, ids[1], 'another@example.invalid')).status).toBe(403);
    jar.set(auth.SESSION_COOKIE, managerSession);
    const link = randomUUID();
    await db.magicLink.create({ data: { email: target.email, token: link, expiresAt: new Date(Date.now() + 60000) } });
    try {
      expect((await requestChange(false)).status).toBe(200);
      expect(await db.user.findUniqueOrThrow({ where: { id: target.id } })).toMatchObject({ isConfirmed: false, role: 'ADMIN' });
      expect(await db.magicLink.findUnique({ where: { token: link } })).toBeNull();
      jar.set(auth.SESSION_COOKIE, memberSession.token);
      expect(await auth.getCurrentUser()).toBeNull();
    } finally {
      await db.magicLink.deleteMany({ where: { email: target.email } });
    }
  });

});
