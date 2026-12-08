import { beforeEach, describe, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({
  user: { id: 'owner', role: 'OWNER', companyId: 'company' } as { id: string; role: string; companyId: string } | null,
  db: { client: { findFirst: vi.fn(), delete: vi.fn() }, invoice: { findFirst: vi.fn(), findMany: vi.fn(), updateMany: vi.fn(), deleteMany: vi.fn() }, proposal: { updateMany: vi.fn() }, recurringInvoice: { deleteMany: vi.fn() }, lead: { updateMany: vi.fn() }, $transaction: vi.fn() },
}));
vi.mock('@/lib/prisma', () => ({ default: state.db }));
vi.mock('@/lib/auth', () => ({ getCurrentUser: async () => state.user }));
vi.mock('@/lib/email', () => ({ sendInvoiceEmail: vi.fn() }));
vi.mock('@/services/InvoiceService', () => ({ createInvoice: vi.fn() }));
vi.mock('@/services/SubscriptionService', () => ({ createRecurringInvoiceSchedule: vi.fn() }));
import { DELETE as deleteInvoice } from '@/app/api/invoices/[id]/route';
import { DELETE as deleteAll } from '@/app/api/invoices/route';
import { DELETE as deleteClient } from '@/app/api/clients/[id]/route';
const request = (body?: unknown) => new Request('http://localhost/api/invoices', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) });
const invoiceRequest = request() as Parameters<typeof deleteInvoice>[0];
beforeEach(() => {
  vi.resetAllMocks();
  state.user = { id: 'owner', role: 'OWNER', companyId: 'company' };
  state.db.invoice.findFirst.mockResolvedValue({ id: 'invoice', status: 'PAID' });
  state.db.client.findFirst.mockResolvedValue({ id: 'client' });
  state.db.invoice.findMany.mockResolvedValue([{ id: 'invoice', recurringParentId: null }]);
  state.db.invoice.deleteMany.mockResolvedValue({ count: 1 });
  state.db.recurringInvoice.deleteMany.mockResolvedValue({ count: 1 });
  state.db.$transaction.mockImplementation(async (callback) => callback(state.db));
});
describe('permanent deletion APIs', () => {
  it.each(['DRAFT','OPEN','PAID','VOID','PARTIALLY_REFUNDED'])('permanently deletes %s invoices', async (status) => {
    state.db.invoice.findFirst.mockResolvedValue({ id: 'invoice', status });
    const response = await deleteInvoice(invoiceRequest, { params: Promise.resolve({ id: 'invoice' }) });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ action: 'deleted', deletedInvoices: 1 });
    expect(state.db.invoice.deleteMany).toHaveBeenCalled();
    expect(state.db.invoice.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'invoice', user: { companyId: 'company' } } }));
  });
  it('requires explicit bulk confirmation before starting a transaction', async () => {
    expect((await deleteAll(request())).status).toBe(400);
    expect(state.db.$transaction).not.toHaveBeenCalled();
  });
  it('deletes all company invoices and empty recurring schedules without filtering by status', async () => {
    const response = await deleteAll(request({ confirmation: 'DELETE_ALL_INVOICES' }));
    expect(response.status).toBe(200);
    expect(state.db.invoice.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { user: { companyId: 'company' } } }));
    expect(state.db.recurringInvoice.deleteMany).toHaveBeenCalledWith({ where: { user: { companyId: 'company' }, invoices: { none: {} } } });
  });
  it('limits member bulk deletion to their own records', async () => {
    state.user = { id: 'member', role: 'USER', companyId: 'company' };
    await deleteAll(request({ confirmation: 'DELETE_ALL_INVOICES' }));
    expect(state.db.invoice.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: 'member' } }));
  });
  it('does not delete an inaccessible client or invoice', async () => {
    state.db.invoice.findFirst.mockResolvedValue(null);
    state.db.client.findFirst.mockResolvedValue(null);
    expect((await deleteInvoice(invoiceRequest, { params: Promise.resolve({ id: 'other-invoice' }) })).status).toBe(404);
    expect((await deleteClient(invoiceRequest, { params: Promise.resolve({ id: 'other-client' }) })).status).toBe(404);
    expect(state.db.$transaction).not.toHaveBeenCalled();
  });
  it('deletes converted clients and their invoices within one transaction', async () => {
    const response = await deleteClient(invoiceRequest, { params: Promise.resolve({ id: 'client' }) });
    expect(response.status).toBe(200);
    expect(state.db.client.findFirst).toHaveBeenCalledWith({ where: { id: 'client', companyId: 'company' }, select: { id: true } });
    expect(state.db.$transaction).toHaveBeenCalledTimes(1);
    expect(state.db.lead.updateMany).toHaveBeenCalledWith({ where: { clientId: 'client' }, data: { clientId: null } });
    expect(state.db.client.delete).toHaveBeenCalled();
  });
  it('requires authentication for every deletion endpoint', async () => {
    state.user = null;
    expect((await deleteAll(request({ confirmation: 'DELETE_ALL_INVOICES' }))).status).toBe(401);
    expect((await deleteClient(invoiceRequest, { params: Promise.resolve({ id: 'client' }) })).status).toBe(401);
    expect((await deleteInvoice(invoiceRequest, { params: Promise.resolve({ id: 'invoice' }) })).status).toBe(401);
    expect(state.db.$transaction).not.toHaveBeenCalled();
  });
});
