import { describe, expect, it } from 'vitest';
import { getInvoiceDisplayTotals, getInvoiceLineDisplayAmount } from '@/lib/invoice-display';

describe('invoice display helpers', () => {
  it('recomputes totals from line fields when cached invoice totals are wrong', () => {
    const invoice = {
      subTotal: 487.5,
      taxAmount: 0,
      total: 487.5,
      items: [
        {
          quantity: 1,
          unitPrice: 450,
          taxRate: 0,
          total: 487.5,
        },
      ],
    };

    expect(getInvoiceLineDisplayAmount(invoice.items[0])).toBe(450);
    expect(getInvoiceDisplayTotals(invoice)).toEqual({
      subtotal: 450,
      tax: 0,
      total: 450,
    });
  });

  it('falls back to calculated values when stored totals are missing', () => {
    const invoice = {
      items: [
        {
          quantity: 2,
          unitPrice: 100,
          taxRate: 5,
        },
      ],
    };

    expect(getInvoiceLineDisplayAmount(invoice.items[0])).toBe(210);
    expect(getInvoiceDisplayTotals(invoice)).toEqual({
      subtotal: 200,
      tax: 10,
      total: 210,
    });
  });
});
