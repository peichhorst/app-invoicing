import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '@prisma/client';
import { productLineValues, resolveRecurringItems, snapshotRecurringItems } from '@/lib/invoice-products';

const db = vi.hoisted(() => ({
  recurringInvoice: { create: vi.fn(), findMany: vi.fn(), update: vi.fn() },
  invoice: { count: vi.fn(), update: vi.fn() },
  client: { findUnique: vi.fn() }, user: { findUnique: vi.fn() },
  product: { findMany: vi.fn() },
}));
const createInvoice = vi.hoisted(() => vi.fn());
vi.mock('@/lib/prisma', () => ({ default: db }));
vi.mock('@/services/InvoiceService', () => ({ createInvoice }));
vi.mock('@/lib/email', () => ({ sendInvoiceEmail: vi.fn() }));
import { createRecurringInvoice, processDueRecurringInvoices } from '@/services/SubscriptionService';
import { validateInvoiceProducts } from '@/lib/invoice-products-server';

const line = { productId: 'hosting', name: 'Hosting', description: 'Monthly hosting', quantity: 2, unitPrice: 19.95, taxRate: 7.5 };

describe('invoice product values', () => {
  it('converts catalog cents to dollars and retains the product identity', () => {
    expect(productLineValues({ id: 'hosting', name: 'Hosting', description: 'Monthly', unitAmount: 1995, currency: 'usd' }))
      .toEqual({ productId: 'hosting', description: 'Hosting - Monthly', unitPrice: 19.95 });
  });
  it('supports zero-price products and rejects unsupported currencies', () => {
    expect(productLineValues({ id: 'free', name: 'Free', description: null, unitAmount: 0, currency: 'USD' }).unitPrice).toBe(0);
    expect(() => productLineValues({ id: 'eur', name: 'Euro', description: null, unitAmount: 500, currency: 'eur' })).toThrow('USD');
  });
  it('normalizes Decimal-like values without losing tax or quantity', () => {
    expect(snapshotRecurringItems([{ ...line, unitPrice: { valueOf: () => 19.95 } }])).toEqual([line]);
  });
  it('keeps legacy amount-only schedules working and fails closed for malformed templates', () => {
    expect(resolveRecurringItems({ items: null, title: 'Legacy', amount: 50 })[0]).toMatchObject({ quantity: 1, unitPrice: 50, productId: null });
    expect(() => resolveRecurringItems({ items: [], title: 'Broken', amount: 50 })).toThrow();
  });
});

describe('recurring invoice product persistence', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    db.recurringInvoice.create.mockResolvedValue({ id: 'series' });
    db.client.findUnique.mockResolvedValue({ id: 'client' });
    db.user.findUnique.mockResolvedValue({ id: 'owner' });
    db.invoice.count.mockResolvedValue(1);
    db.product.findMany.mockResolvedValue([{ id: 'hosting', currency: 'usd', unitAmount: 99999 }]);
    createInvoice.mockResolvedValue({ id: 'generated' });
  });
  it('stores all original lines even when the first invoice is saved without sending', async () => {
    await createRecurringInvoice({ clientId: 'client', userId: 'owner', title: 'Hosting', amount: new Prisma.Decimal(42.89), interval: 'month', nextSendDate: new Date(), sendFirstNow: false, items: [{ ...line, unitPrice: new Prisma.Decimal(line.unitPrice), taxRate: new Prisma.Decimal(line.taxRate) }] });
    expect(db.recurringInvoice.create).toHaveBeenCalledWith({ data: expect.objectContaining({ items: [line] }) });
    expect(createInvoice).not.toHaveBeenCalled();
  });
  it('generates the next invoice using saved prices, quantities, tax, and product links', async () => {
    db.recurringInvoice.findMany.mockResolvedValue([{ id: 'series', userId: 'owner', clientId: 'client', title: 'Hosting', interval: 'month', amount: 42.89, items: [line] }]);
    const result = await processDueRecurringInvoices();
    expect(result).toEqual({ processed: 1, errors: [] });
    expect(createInvoice).toHaveBeenCalledWith(expect.objectContaining({ items: [line] }));
  });
  it('retains agreed billing after a catalog product is deleted', async () => {
    db.product.findMany.mockResolvedValue([]);
    db.recurringInvoice.findMany.mockResolvedValue([{ id: 'series', userId: 'owner', clientId: 'client', title: 'Hosting', interval: 'month', amount: 42.89, items: [line] }]);
    expect((await processDueRecurringInvoices()).processed).toBe(1);
    expect(createInvoice).toHaveBeenCalledWith(expect.objectContaining({ items: [{ ...line, productId: null }] }));
  });
  it('rejects invalid or non-USD product references before persistence', async () => {
    db.product.findMany.mockResolvedValue([{ id: 'hosting', currency: 'eur' }]);
    await expect(validateInvoiceProducts([line])).rejects.toThrow('USD');
    db.product.findMany.mockResolvedValue([]);
    await expect(validateInvoiceProducts([line])).rejects.toThrow('unavailable');
  });
  it('allows custom line items without querying the catalog', async () => {
    await validateInvoiceProducts([{ productId: null }]);
    expect(db.product.findMany).not.toHaveBeenCalled();
  });
});
