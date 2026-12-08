import { beforeEach, describe, expect, it, vi } from 'vitest';
import { canManageCompanySettings } from '@/lib/company-permissions';
const state = vi.hoisted(() => ({
  role: 'SUPERADMIN',
  db: { company: { findUnique: vi.fn(), update: vi.fn() }, position: { findFirst: vi.fn(), upsert: vi.fn() }, user: { update: vi.fn() }, $transaction: vi.fn() },
}));
vi.mock('@/lib/auth', () => ({ getCurrentUser: async () => ({ id: 'manager', role: state.role, companyId: 'own-company' }) }));
vi.mock('@/lib/prisma', () => ({ default: state.db }));
import { PUT } from '@/app/api/company/route';
beforeEach(() => {
  vi.resetAllMocks();
  state.role = 'SUPERADMIN';
  state.db.company.findUnique.mockResolvedValue({ id: 'own-company', name: 'My Workspace' });
  state.db.company.update.mockResolvedValue({ id: 'own-company', name: 'My Workspace', venmoHandle: '@business', zelleHandle: 'business@example.com' });
  state.db.position.upsert.mockResolvedValue({ id: 'position' });
  state.db.$transaction.mockImplementation(async (callback) => callback(state.db));
});
describe('workspace settings management', () => {
  it.each(['OWNER', 'ADMIN', 'SUPERADMIN'])('allows %s without needing multiple assigned roles', (role) => {
    expect(canManageCompanySettings(role)).toBe(true);
  });
  it.each(['USER', 'unknown', '', null, undefined])('rejects non-management role %s', (role) => {
    expect(canManageCompanySettings(role)).toBe(false);
  });
  it.each(['OWNER', 'ADMIN', 'SUPERADMIN'])('saves payment fields for %s within the current company only', async (role) => {
    state.role = role;
    const response = await PUT(new Request('http://localhost/api/company', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ companyId: 'other-company', venmoHandle: '@business', zelleHandle: 'business@example.com' }) }));
    expect(response.status).toBe(200);
    expect(state.db.company.update).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'own-company' }, data: expect.objectContaining({ venmoHandle: '@business', zelleHandle: 'business@example.com' }) }));
  });
  it('blocks regular users from changing payment settings', async () => {
    state.role = 'USER';
    const response = await PUT(new Request('http://localhost/api/company', { method: 'PUT', body: JSON.stringify({ venmoHandle: '@other' }) }));
    expect(response.status).toBe(403);
    expect(state.db.company.update).not.toHaveBeenCalled();
  });
});

describe('custom payment instructions API', () => {
  const request = (body: unknown) => new Request('http://localhost/api/company', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  it('saves trimmed text within the session workspace', async () => {
    expect((await PUT(request({ companyId: 'other', customPaymentInstructions: '  Pay by bank transfer.  ' }))).status).toBe(200);
    expect(state.db.company.update).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'own-company' }, data: expect.objectContaining({ customPaymentInstructions: 'Pay by bank transfer.' }) }));
  });
  it.each([null, '', '   '])('clears disabled or blank instructions: %j', async value => {
    expect((await PUT(request({ customPaymentInstructions: value }))).status).toBe(200);
    expect(state.db.company.update.mock.lastCall![0].data.customPaymentInstructions).toBeNull();
  });
  it('preserves saved instructions when the field is omitted', async () => {
    await PUT(request({ name: 'Workspace' }));
    expect(state.db.company.update.mock.lastCall![0].data).not.toHaveProperty('customPaymentInstructions');
  });
  it.each([100, {}, 'a'.repeat(1001)])('rejects invalid instructions before writes', async value => {
    expect((await PUT(request({ customPaymentInstructions: value }))).status).toBe(400);
    expect(state.db.company.update).not.toHaveBeenCalled();
  });
  it('rejects non-managers', async () => {
    state.role = 'USER';
    expect((await PUT(request({ customPaymentInstructions: 'Untrusted' }))).status).toBe(403);
    expect(state.db.company.update).not.toHaveBeenCalled();
  });
});
