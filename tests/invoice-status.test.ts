import { describe, expect, it } from 'vitest';
import { InvoiceStatus } from '@prisma/client';
import { getInvoiceStatusLabel, hasInvoiceBeenSent } from '@/lib/invoice-status';

describe('invoice status helpers', () => {
  it('keeps unsent open invoices distinct from sent invoices', () => {
    expect(getInvoiceStatusLabel(InvoiceStatus.DRAFT, 0)).toBe('Draft');
    expect(getInvoiceStatusLabel(InvoiceStatus.OPEN, 0)).toBe('Open');
    expect(getInvoiceStatusLabel(InvoiceStatus.OPEN, 1)).toBe('Sent');
    expect(getInvoiceStatusLabel(InvoiceStatus.OPEN, 2)).toBe('Sent (2)');
  });

  it('tracks sent state from sent count only', () => {
    expect(hasInvoiceBeenSent(0)).toBe(false);
    expect(hasInvoiceBeenSent(undefined)).toBe(false);
    expect(hasInvoiceBeenSent(1)).toBe(true);
  });
});

describe('paid invoice method labels', () => {
  it.each([['check', 'Check'], ['venmo', 'Venmo'], ['zelle', 'Zelle'], ['cash', 'Cash']])('shows Paid by %s', (method, label) => {
    expect(getInvoiceStatusLabel(InvoiceStatus.PAID, 1, [{ provider: 'manual', status: 'succeeded', metadata: { manualPaymentMethod: method } }])).toBe(`Paid by ${label}`);
  });
  it('uses a recorded custom method and normalizes known method names', () => {
    expect(getInvoiceStatusLabel(InvoiceStatus.PAID, 1, [{ provider: 'manual', status: 'succeeded', metadata: { manualPaymentMethod: 'other', manualPaymentMethodOther: ' Wire transfer ' } }])).toBe('Paid by Wire transfer');
    expect(getInvoiceStatusLabel(InvoiceStatus.PAID, 1, [{ provider: 'manual', status: 'succeeded', metadata: { manualPaymentMethod: ' CHECK ' } }])).toBe('Paid by Check');
  });
  it('keeps older manual payments readable without guessing their method', () => {
    for (const metadata of [null, [], 'old value', {}, { manualPaymentMethod: 'unknown' }]) {
      expect(getInvoiceStatusLabel(InvoiceStatus.PAID, 0, [{ provider: 'manual', status: 'succeeded', metadata }])).toBe('Paid');
    }
  });
  it('preserves online and legacy paid labels', () => {
    expect(getInvoiceStatusLabel(InvoiceStatus.PAID, 1, [{ provider: 'stripe', status: 'succeeded' }])).toBe('Paid Online');
    expect(getInvoiceStatusLabel(InvoiceStatus.PAID, 1)).toBe('Paid');
  });
  it('ignores failed attempts and uses the newest successful record in the supplied order', () => {
    expect(getInvoiceStatusLabel(InvoiceStatus.PAID, 1, [
      { provider: 'stripe', status: 'failed' },
      { provider: 'manual', status: 'succeeded', metadata: { manualPaymentMethod: 'zelle' } },
      { provider: 'stripe', status: 'succeeded' },
    ])).toBe('Paid by Zelle');
  });
  it('preserves partial payment and refund statuses', () => {
    const payments = [{ provider: 'manual', status: 'refunded', metadata: { manualPaymentMethod: 'check' } }];
    expect(getInvoiceStatusLabel(InvoiceStatus.REFUNDED, 1, payments)).toBe('Refunded');
    expect(getInvoiceStatusLabel(InvoiceStatus.PARTIALLY_PAID, 1, payments)).toBe('Partially Paid');
  });
});
