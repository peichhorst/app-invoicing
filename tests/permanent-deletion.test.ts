import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Prisma } from '@prisma/client';
import { deleteClientRecords, deleteClientsRecords, deleteInvoiceRecords, invoiceDeletionScope } from '@/services/permanent-deletion';
const db = {
  invoice: { findMany: vi.fn(), updateMany: vi.fn(), deleteMany: vi.fn() },
  proposal: { updateMany: vi.fn() },
  recurringInvoice: { deleteMany: vi.fn() },
  lead: { updateMany: vi.fn() },
  client: { delete: vi.fn(), deleteMany: vi.fn() },
};
const tx = db as unknown as Prisma.TransactionClient;
beforeEach(() => {
  vi.resetAllMocks();
  db.invoice.findMany.mockResolvedValue([{ id: 'paid-invoice', recurringParentId: 'series' }]);
  db.invoice.deleteMany.mockResolvedValue({ count: 1 });
  db.recurringInvoice.deleteMany.mockResolvedValue({ count: 1 });
});
describe('permanent billing deletion', () => {
  it('scopes company-wide deletion to owners/admins and keeps ordinary users within their account', () => {
    expect(invoiceDeletionScope({ id: 'owner', role: 'OWNER', companyId: 'a' })).toEqual({ user: { companyId: 'a' } });
    expect(invoiceDeletionScope({ id: 'admin', role: 'ADMIN', company: { id: 'a' } })).toEqual({ user: { companyId: 'a' } });
    expect(invoiceDeletionScope({ id: 'member', role: 'USER', companyId: 'a' })).toEqual({ userId: 'member' });
    expect(invoiceDeletionScope({ id: 'owner', role: 'OWNER' })).toEqual({ userId: 'owner' });
    expect(invoiceDeletionScope({ id: 'platform', role: 'SUPERADMIN' })).toEqual({ userId: 'platform' });
  });
  it('deletes invoices without checking payment history or changing status to VOID', async () => {
    expect(await deleteInvoiceRecords(tx, { userId: 'owner' })).toEqual({ deletedInvoices: 1, deletedSchedules: 1 });
    expect(db.invoice.findMany).toHaveBeenCalledWith({ where: { userId: 'owner' }, select: { id: true, recurringParentId: true } });
    expect(db.invoice.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ['paid-invoice'] } } });
    expect(db.invoice.updateMany).toHaveBeenCalledWith({ where: { parentInvoiceId: { in: ['paid-invoice'] } }, data: { parentInvoiceId: null } });
  });
  it('detaches proposal conversions and deletes only schedules with no remaining invoices', async () => {
    await deleteInvoiceRecords(tx, { id: 'paid-invoice' });
    expect(db.proposal.updateMany).toHaveBeenCalledWith({ where: { invoiceId: { in: ['paid-invoice'] } }, data: { invoiceId: null } });
    expect(db.recurringInvoice.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ['series'] }, invoices: { none: {} } } });
  });
  it('handles an empty invoice scope without touching other records', async () => {
    db.invoice.findMany.mockResolvedValue([]);
    expect(await deleteInvoiceRecords(tx, { userId: 'empty' })).toEqual({ deletedInvoices: 0, deletedSchedules: 0 });
    expect(db.invoice.deleteMany).not.toHaveBeenCalled();
    expect(db.recurringInvoice.deleteMany).not.toHaveBeenCalled();
  });
  it('unlinks the original converted lead and removes all client billing before deleting the client', async () => {
    await deleteClientRecords(tx, 'booking-client');
    expect(db.lead.updateMany).toHaveBeenCalledWith({ where: { clientId: 'booking-client' }, data: { clientId: null } });
    expect(db.invoice.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { clientId: 'booking-client' } }));
    expect(db.recurringInvoice.deleteMany).toHaveBeenCalledWith({ where: { clientId: 'booking-client' } });
    expect(db.client.delete).toHaveBeenCalledWith({ where: { id: 'booking-client' } });
    expect(db.lead.updateMany.mock.invocationCallOrder[0]).toBeLessThan(db.client.delete.mock.invocationCallOrder[0]);
  });
  it('propagates database failures so the caller can roll back the whole transaction', async () => {
    db.invoice.deleteMany.mockRejectedValue(new Error('database failure'));
    await expect(deleteClientRecords(tx, 'booking-client')).rejects.toThrow('database failure');
    expect(db.client.delete).not.toHaveBeenCalled();
  });
});

describe('selected client batch cleanup', () => {
  it('cleans all selected client billing in a batch while preserving original leads', async () => {
    db.client.deleteMany.mockResolvedValue({ count: 2 });
    expect(await deleteClientsRecords(tx, ['a', 'b'])).toMatchObject({ deletedClients: 2, deletedInvoices: 1, deletedSchedules: 2 });
    expect(db.lead.updateMany).toHaveBeenCalledWith({ where: { clientId: { in: ['a', 'b'] } }, data: { clientId: null } });
    expect(db.invoice.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { clientId: { in: ['a', 'b'] } } }));
    expect(db.client.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ['a', 'b'] } } });
    expect(db.client.delete).not.toHaveBeenCalled();
  });
});
