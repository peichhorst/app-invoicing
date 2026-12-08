import { beforeEach, expect, it, vi } from 'vitest';

const mail = vi.hoisted(() => ({ send: vi.fn(), findMany: vi.fn() }));
vi.mock('resend', () => ({ Resend: class { emails = { send: mail.send }; } }));
vi.mock('@/lib/prisma', () => ({ default: { user: { findMany: mail.findMany } } }));

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv('RESEND_API_KEY', 'test-only');
  mail.send.mockReset();
  mail.findMany.mockReset();
});

it('delivers a private notice to each Superadmin and tolerates an individual provider failure', async () => {
  mail.findMany.mockResolvedValue([{ email: 'a@example.invalid' }, { email: 'b@example.invalid' }]);
  mail.send.mockResolvedValueOnce({ error: { message: 'Rejected' } }).mockResolvedValueOnce({ error: null });
  const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    const { notifySuperadminsOfConfirmation } = await import('@/lib/email');
    await notifySuperadminsOfConfirmation('owner@example.invalid');
    expect(mail.findMany).toHaveBeenCalledWith({ where: { role: 'SUPERADMIN' }, select: { email: true } });
    expect(mail.send.mock.calls.map(([payload]) => payload.to)).toEqual([['a@example.invalid'], ['b@example.invalid']]);
    expect(mail.send.mock.calls[0][0].text).toContain('owner@example.invalid');
    expect(logged).toHaveBeenCalledWith('Undelivered Superadmin confirmation emails:', 1);
  } finally {
    logged.mockRestore();
    vi.unstubAllEnvs();
  }
});
