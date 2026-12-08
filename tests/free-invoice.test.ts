import { formatInvoiceAddress } from '../src/lib/invoice-address';
import { describe, expect, it } from 'vitest';
import { findSupportPlaybookResponse } from '../src/services/supportPlaybooks';
import { freeInvoiceSchema, buildFreeInvoice, freeInvoiceFilename, type FreeInvoiceValues } from '../src/lib/free-invoice';
const draft: FreeInvoiceValues = {
  businessName: 'Sample Studio', businessEmail: 'studio@example.invalid', businessAddress: '100 Example Road',
  clientName: 'Sample Client', clientEmail: '', clientAddress: '200 Example Avenue', invoiceNumber: 'INV-1001',
  issueDate: '2026-11-30', dueDate: '2026-12-15', notes: 'Thank you', paymentInstructions: 'Pay by check',
  items: [{ description: 'Design services', quantity: 2, unitPrice: 125, taxRate: 8.25 }, { description: 'Hosting', quantity: 1, unitPrice: 10, taxRate: 0 }],
};
describe('free invoice validation and shared totals', () => {
  it('routes anonymous invoice support to the public tool', () => {
    const answer = findSupportPlaybookResponse('Create an invoice without login');
    expect(answer?.text).toContain('/free-invoice-generator');
    expect(answer?.text).toContain('Download PDF');
  });
  it('uses shared totals for taxed and untaxed lines and includes both addresses', () => {
    const data = buildFreeInvoice(freeInvoiceSchema.parse(draft));
    expect(data.totals).toEqual({ subtotal: 260, tax: 20.63, total: 280.63 });
    expect(data.client.address).toBe(draft.clientAddress);
    expect(data.user.company.addressLine1).toBe(draft.businessAddress);
    expect(data.invoice).not.toHaveProperty('id');
    expect(data.user.company).not.toHaveProperty('stripeAccountId');
  });
  it.each([
    { businessName: '' }, { clientName: '' }, { invoiceNumber: '' }, { businessEmail: 'invalid' },
    { issueDate: '2026-02-30' }, { issueDate: 'bad' }, { dueDate: '2026-11-01' }, { items: [] },
    { items: [{ ...draft.items[0], quantity: -1 }] }, { items: [{ ...draft.items[0], quantity: 1.5 }] },
    { items: [{ ...draft.items[0], unitPrice: Infinity }] }, { items: [{ ...draft.items[0], taxRate: 101 }] },
    { items: [{ ...draft.items[0], unitPrice: 1.001 }] }, { items: Array(51).fill(draft.items[0]) },
  ])('rejects invalid download data %j', change => {
    expect(freeInvoiceSchema.safeParse({ ...draft, ...change }).success).toBe(false);
  });
  it('accepts an optional due date and no contact emails', () => {
    expect(freeInvoiceSchema.safeParse({ ...draft, businessEmail: '', dueDate: '' }).success).toBe(true);
  });
  it('bounds and sanitizes the downloaded filename', () => {
    expect(freeInvoiceFilename('../../private/file')).toBe('invoice-------private-file.pdf');
    expect(freeInvoiceFilename('a'.repeat(100))).toHaveLength(62);
  });
});

describe('structured invoice addresses', () => {
  it('does not add the default country alone to an empty invoice', () => {
    expect(formatInvoiceAddress({ street: '', suite: '', city: '', state: '', postalCode: '', country: 'United States' })).toBe('');
  });
  it('formats optional fields consistently without blank lines or commas', () => {
    expect(formatInvoiceAddress({ street: ' 123 Example Street ', suite: ' Suite 200 ', city: 'Springfield', state: 'Illinois', postalCode: '62701', country: 'United States' }))
      .toBe('123 Example Street\nSuite 200\nSpringfield, Illinois 62701\nUnited States');
    expect(formatInvoiceAddress({ street: '456 Example Road', suite: '', city: '', state: '', postalCode: '', country: '' })).toBe('456 Example Road');
  });
});

describe('optional free invoice payment methods', () => {
  const methods = { venmoEnabled: true, venmoHandle: '@sample-studio', zelleEnabled: true, zelleHandle: 'billing@example.invalid', checkEnabled: true, checkPayee: 'Sample Studio LLC' };
  it('maps enabled methods into the existing invoice payment presentation', () => {
    const data = buildFreeInvoice(freeInvoiceSchema.parse({ ...draft, paymentOptions: methods }));
    expect(data.user.company).toMatchObject({ venmoHandle: '@sample-studio', zelleHandle: 'billing@example.invalid', mailToAddressEnabled: true, mailToAddressTo: 'Sample Studio LLC' });
  });
  it('does not include details from unchecked methods', () => {
    const data = buildFreeInvoice(freeInvoiceSchema.parse({ ...draft, paymentOptions: { ...methods, venmoEnabled: false, zelleEnabled: false, checkEnabled: false } }));
    expect(data.user.company).toMatchObject({ venmoHandle: '', zelleHandle: '', mailToAddressEnabled: false, mailToAddressTo: '' });
  });
  it.each(['venmoHandle', 'zelleHandle', 'checkPayee'])('requires the enabled method detail: %s', field => {
    expect(freeInvoiceSchema.safeParse({ ...draft, paymentOptions: { ...methods, [field]: '  ' } }).success).toBe(false);
  });
});
