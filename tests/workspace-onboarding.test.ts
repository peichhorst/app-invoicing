import { beforeEach, describe, expect, it, vi } from 'vitest';
import { requiredWorkspaceSetup } from '@/lib/workspace-onboarding';
import { completeWorkspaceSetup } from '@/app/onboarding/actions';
import DashboardLayout from '@/app/dashboard/layout';

const { session, tx } = vi.hoisted(() => ({
  session: vi.fn(),
  tx: { user: { updateMany: vi.fn(), update: vi.fn() }, company: { update: vi.fn(), upsert: vi.fn() } },
}));
vi.mock('@/lib/auth', () => ({ getCurrentUser: session }));
vi.mock('@/lib/prisma', () => ({ default: { $transaction: (work: (value: typeof tx) => unknown) => work(tx) } }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: (url: string) => { throw new Error('redirect ' + url); } }));

const owner = { id: 'owner', role: 'OWNER', name: '', isConfirmed: true, companyId: 'company',
  company: { ownerId: 'owner', isOnboarded: false } };

beforeEach(() => {
  vi.resetAllMocks();
  session.mockResolvedValue(owner);
  tx.user.updateMany.mockResolvedValue({ count: 1 });
  tx.company.update.mockResolvedValue({ id: 'company', name: 'Studio' });
});

describe('workspace setup', () => {
  it('protects the dashboard and accepts a completed legacy workspace', async () => {
    await expect(DashboardLayout({ children: 'ok' })).rejects.toThrow('redirect /onboarding');
    session.mockResolvedValue({ ...owner, company: { ...owner.company, isOnboarded: true } });
    expect(await DashboardLayout({ children: 'ok' })).toBe('ok');
  });

  it('preserves support and platform access', () => {
    expect(requiredWorkspaceSetup({ ...owner, switchBackEmail: 'support@example.invalid' })).toBeNull();
    expect(requiredWorkspaceSetup({ ...owner, role: 'SUPERADMIN' })).toBeNull();
  });

  it('admits a named team member, even while the owner is still setting up', () => {
    expect(requiredWorkspaceSetup({ ...owner, id: 'member', role: 'USER', name: 'Avery' })).toBeNull();
  });

  it('validates required names on the server before writing', async () => {
    const form = new FormData();
    form.set('name', '   ');
    expect(await completeWorkspaceSetup('', form)).toContain('name your clients');
    form.set('name', 'My Business');
    expect(await completeWorkspaceSetup('', form)).toContain('name your clients');
    expect(tx.user.updateMany).not.toHaveBeenCalled();
  });

  it('saves owner and workspace names in the completion transaction', async () => {
    const form = new FormData();
    session.mockResolvedValue({ ...owner, name: 'Avery' });
    form.set('name', '  Studio  ');
    await expect(completeWorkspaceSetup('', form)).rejects.toThrow('redirect /dashboard');
    expect(tx.user.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: { name: 'Avery', isOnboarded: true } }));
    expect(tx.company.update).toHaveBeenCalledWith(expect.objectContaining({ data: { name: 'Studio', isOnboarded: true } }));
  });

  it('ignores injected workspace fields from an invited admin', async () => {
    session.mockResolvedValue({ ...owner, id: 'member', role: 'ADMIN' });
    const form = new FormData();
    form.set('name', 'Jordan'); form.set('useBusinessName', 'on'); form.set('businessName', 'Another company');
    await expect(completeWorkspaceSetup('', form)).rejects.toThrow('redirect /dashboard');
    expect(tx.user.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: { name: 'Jordan', isOnboarded: true } }));
    expect(tx.company.update).not.toHaveBeenCalled();
  });
});

describe('owner setup custom payment instructions', () => {
  it('saves checked instructions in the existing completion transaction', async () => {
    const form = new FormData(); form.set('name', 'Studio'); form.set('customPaymentInstructionsEnabled', 'on'); form.set('customPaymentInstructions', '  Pay by transfer.  ');
    await expect(completeWorkspaceSetup('', form)).rejects.toThrow('redirect /dashboard');
    expect(tx.company.update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ customPaymentInstructions: 'Pay by transfer.' }) }));
  });
  it.each(['', 'a'.repeat(1001)])('validates enabled instructions before any writes', async instructions => {
    const form = new FormData(); form.set('name', 'Studio'); form.set('customPaymentInstructionsEnabled', 'on'); form.set('customPaymentInstructions', instructions);
    expect(await completeWorkspaceSetup('', form)).toContain('custom payment instructions');
    expect(tx.user.updateMany).not.toHaveBeenCalled();
  });
  it('ignores hidden instruction text when unchecked', async () => {
    const form = new FormData(); form.set('name', 'Studio'); form.set('customPaymentInstructions', 'Old draft');
    await expect(completeWorkspaceSetup('', form)).rejects.toThrow('redirect /dashboard');
    expect(tx.company.update.mock.lastCall![0].data).not.toHaveProperty('customPaymentInstructions');
  });
  it('can skip payment details while the checkbox is selected and preserves saved instructions', async () => {
    const form = new FormData();
    form.set('name', 'Studio');
    form.set('skipPaymentDetails', 'on');
    form.set('customPaymentInstructionsEnabled', 'on');
    form.set('customPaymentInstructions', '');
    await expect(completeWorkspaceSetup('', form)).rejects.toThrow('redirect /dashboard');
    expect(tx.company.update.mock.lastCall![0].data).not.toHaveProperty('customPaymentInstructions');
  });
  it('does not allow members to change workspace instructions', async () => {
    session.mockResolvedValue({ ...owner, id: 'member', role: 'ADMIN' });
    const form = new FormData(); form.set('name', 'Jordan'); form.set('customPaymentInstructionsEnabled', 'on'); form.set('customPaymentInstructions', 'Injected');
    await expect(completeWorkspaceSetup('', form)).rejects.toThrow('redirect /dashboard');
    expect(tx.company.update).not.toHaveBeenCalled();
  });
});
