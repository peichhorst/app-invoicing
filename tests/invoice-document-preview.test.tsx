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
    [true, null, 'Make Checks Payable To:</p><p>Studio</p>'],
    [true, 'Studio LLC', 'Make Checks Payable To:</p><p>Studio LLC</p>'],
    [false, 'Studio LLC', null],
  ] as const)('renders the configured check payee only when checks are enabled', (enabled, payee, expected) => {
    const company = { name: 'Studio', mailToAddressEnabled: enabled, mailToAddressTo: payee };
    const paymentMethods = resolveInvoicePaymentMethods({ company, mailToAddressTo: 'Old personal payee' });
    const markup = renderToStaticMarkup(<DocumentPreview type="invoice" company={company} lineItems={[]}
      totals={{ subtotal: 12, total: 12 }} paymentMethods={paymentMethods} />);
    if (expected) expect(markup).toContain(expected);
    else expect(markup).not.toContain('Make Checks Payable To:');
    expect(markup).not.toContain('Old personal payee');
  });
});

it('renders multiline line-item descriptions with wrapping and preserved line breaks', () => {
  const description = 'Website design\nIncludes two review rounds';
  const markup = renderToStaticMarkup(<DocumentPreview type="invoice"
    lineItems={[{ description, quantity: 1, rate: 100, amount: 100 }]}
    totals={{ subtotal: 100, total: 100 }} />);
  expect(markup).toMatch(/<td[^>]*whitespace-pre-wrap[^>]*>Website design\nIncludes two review rounds<\/td>/);
});

it('shows the online payment action before the configured payment cards', () => {
  const paymentMethods = resolveInvoicePaymentMethods({ company: {
    stripeAccountId: 'acct_test',
    stripePublishableKey: 'pk_test',
    venmoHandle: '@studio',
    zelleHandle: 'studio@example.invalid',
    mailToAddressEnabled: true,
    mailToAddressTo: 'Studio LLC',
  } }, { invoiceId: 'invoice', includeQr: false });
  const markup = renderToStaticMarkup(<DocumentPreview type="invoice" lineItems={[]}
    totals={{ subtotal: 100, total: 100 }} paymentMethods={paymentMethods} />);
  expect(markup).toMatch(/<a[^>]*href="[^"]+invoice=invoice"[^>]*>Pay Invoice Online<\/a>.*>Venmo<.*>Zelle<.*>Check</);
});
