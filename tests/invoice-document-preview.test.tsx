import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { resolveInvoicePaymentMethods } from '@/lib/invoice-presentation';
import DocumentPreview from '@/components/invoicing/DocumentPreview';

describe('invoice document preview', () => {
  it('renders the invoice title and entered notes', () => {
    const markup = renderToStaticMarkup(
      <DocumentPreview
        type="invoice"
        company={{ name: 'ClientWave Test Company' }}
        lineItems={[]}
        totals={{ subtotal: 0, total: 0 }}
        proposalTitle="Website redesign"
        notes="Please remit payment within 14 days."
      />,
    );

    expect(markup).toContain('Website redesign');
    expect(markup).toContain('Please remit payment within 14 days.');
    expect(markup).not.toContain('No notes added.');
  });
  it.each([
    [true, null, 'Make checks payable to Studio.'],
    [true, 'Studio LLC', 'Make checks payable to Studio LLC.'],
    [false, 'Studio LLC', null],
  ] as const)('renders the configured check payee only when checks are enabled', (enabled, payee, expected) => {
    const company = { name: 'Studio', mailToAddressEnabled: enabled, mailToAddressTo: payee };
    const paymentMethods = resolveInvoicePaymentMethods({ company, mailToAddressTo: 'Old personal payee' });
    const markup = renderToStaticMarkup(<DocumentPreview type="invoice" company={company} lineItems={[]}
      totals={{ subtotal: 12, total: 12 }} paymentMethods={paymentMethods} />);
    if (expected) expect(markup).toContain(expected);
    else expect(markup).not.toContain('Make checks payable to');
    expect(markup).not.toContain('Old personal payee');
  });
});
