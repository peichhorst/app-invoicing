import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({
  user: { id: 'owner', role: 'OWNER', companyId: 'company' } as { id: string; role: string; companyId: string | null } | null,
  db: {
    client: { findMany: vi.fn(), deleteMany: vi.fn() },
    lead: { findMany: vi.fn(), deleteMany: vi.fn(), updateMany: vi.fn() },
    invoice: { findMany: vi.fn(), updateMany: vi.fn(), deleteMany: vi.fn() },
    proposal: { updateMany: vi.fn() }, recurringInvoice: { deleteMany: vi.fn() }, $transaction: vi.fn(),
  },
}));
vi.mock('@/lib/prisma', () => ({ default: state.db }));
vi.mock('@/lib/auth', () => ({ getCurrentUser: async () => state.user }));
import { POST as clients } from '@/app/api/clients/bulk-delete/route';
import { POST as leads } from '@/app/api/leads/bulk-delete/route';
const request = (payload: unknown = { ids: ['a', 'b'], confirmation: 'DELETE_SELECTED' }) => new Request('http://localhost/api/bulk-delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
beforeEach(() => {
  vi.resetAllMocks();
  state.user = { id: 'owner', role: 'OWNER', companyId: 'company' };
  state.db.client.findMany.mockResolvedValue([{ id: 'a' }, { id: 'b' }]);
  state.db.lead.findMany.mockResolvedValue([{ id: 'a' }, { id: 'b' }]);
  state.db.invoice.findMany.mockResolvedValue([]);
  state.db.client.deleteMany.mockResolvedValue({ count: 2 });
  state.db.lead.deleteMany.mockResolvedValue({ count: 2 });
  state.db.recurringInvoice.deleteMany.mockResolvedValue({ count: 0 });
  state.db.$transaction.mockImplementation(async (callback) => callback(state.db));
});
afterEach(() => { vi.restoreAllMocks(); });
describe('selected leads and clients deletion', () => {
  it.each([clients, leads])('requires authentication', async (handler) => {
    state.user = null;
    expect((await handler(request())).status).toBe(401);
    expect(state.db.$transaction).not.toHaveBeenCalled();
  });
  it('requires company association', async () => {
    state.user = { id: 'owner', role: 'OWNER', companyId: null };
    expect((await clients(request())).status).toBe(403);
    expect(state.db.$transaction).not.toHaveBeenCalled();
  });
  it.each([{ ids: [], confirmation: 'DELETE_SELECTED' }, { ids: ['a'] }, { ids: [' '], confirmation: 'DELETE_SELECTED' }, { ids: 'all', confirmation: 'DELETE_SELECTED' }])('rejects invalid or unconfirmed requests', async (body) => {
    expect((await clients(request(body))).status).toBe(400);
    expect(state.db.$transaction).not.toHaveBeenCalled();
  });
  it('authorizes and deletes only selected company clients using billing cleanup', async () => {
    const response = await clients(request());
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ok: true, deletedClients: 2 });
    expect(state.db.client.findMany).toHaveBeenCalledWith({ where: { companyId: 'company', id: { in: ['a', 'b'] }, isLead: false }, select: { id: true } });
    expect(state.db.lead.updateMany).toHaveBeenCalledWith({ where: { clientId: { in: ['a', 'b'] } }, data: { clientId: null } });
    expect(state.db.client.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ['a', 'b'] } } });
    expect(state.db.$transaction).toHaveBeenCalledTimes(1);
  });
  it('deletes selected leads without deleting converted clients or invoices', async () => {
    const response = await leads(request());
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ deletedLeads: 2 });
    expect(state.db.lead.deleteMany).toHaveBeenCalledWith({ where: { companyId: 'company', id: { in: ['a', 'b'] } } });
    expect(state.db.client.deleteMany).not.toHaveBeenCalled();
    expect(state.db.invoice.deleteMany).not.toHaveBeenCalled();
  });
  it.each([clients, leads])('limits members to assigned records within their own company', async (handler) => {
    state.user = { id: 'member', role: 'USER', companyId: 'company' };
    expect((await handler(request())).status).toBe(200);
    const find = handler === clients ? state.db.client.findMany : state.db.lead.findMany;
    expect(find).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ companyId: 'company', assignedToId: 'member' }) }));
  });
  it('deduplicates selected IDs', async () => {
    expect((await clients(request({ ids: ['a', 'b', 'a'], confirmation: 'DELETE_SELECTED' }))).status).toBe(200);
    expect(state.db.client.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ['a', 'b'] } } });
  });
  it.each([clients, leads])('rejects the entire batch when a record is missing or unauthorized', async (handler) => {
    state.db.client.findMany.mockResolvedValue([{ id: 'a' }]);
    state.db.lead.findMany.mockResolvedValue([{ id: 'a' }]);
    expect((await handler(request())).status).toBe(404);
    expect(state.db.client.deleteMany).not.toHaveBeenCalled();
    expect(state.db.lead.deleteMany).not.toHaveBeenCalled();
    expect(state.db.lead.updateMany).not.toHaveBeenCalled();
  });
  it('reports transaction errors without claiming partial success', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    state.db.client.deleteMany.mockRejectedValue(new Error('database error'));
    const response = await clients(request());
    expect(response.status).toBe(500);
    expect((await response.json()).error).toContain('No changes were saved');
  });
});
