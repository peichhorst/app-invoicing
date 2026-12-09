import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { ReactElement } from 'react';

const mock = vi.hoisted(() => ({ find: vi.fn(), send: vi.fn() }));
vi.mock('@/lib/prisma', () => ({ default: { invoice: { findFirst: mock.find }, clientPortalUser: { findFirst: async () => ({ portalToken: "test-portal" }) } } }));
vi.mock('@/lib/auth', () => ({ getCurrentUser: async () => ({ id: 'owner', role: 'OWNER', companyId: 'company' }) }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock('resend', () => ({ Resend: class { emails = { send: mock.send }; } }));
vi.mock('@react-pdf/renderer', () => ({ renderToBuffer: async () => Buffer.from('mock attachment') }));
vi.mock('@/components/InvoicePDF', () => ({ InvoicePDF: () => null }));

import InvoiceDetailPage from '@/app/dashboard/(with-shell)/invoices/[id]/page';
import InvoiceView from '@/app/p/[slug]/view/page';
import InvoicePaidDateEditor from '@/components/invoices/InvoicePaidDateEditor';

const paidAt = new Date('2026-11-10T12:00:00Z');
const client = { contactName: 'Test Client', email: 'client@example.invalid' };
const user = { company: { customPaymentInstructions: 'Pay by transfer <reference>', name: 'Test Company', venmoHandle: 'receipt-test', zelleHandle: 'zelle@example.invalid' } };
const invoice = {
  id: 'invoice', shortCode: 'receipt-test', invoiceNumber: '1001', status: 'PAID',
  currency: 'USD', total: 20, subTotal: 20, pdfUrl: 'https://example.invalid/archive.pdf',
  paidAt, updatedAt: new Date('2026-11-25T12:00:00Z'), items: [], user, client,
};
beforeAll(() => { vi.stubGlobal('React', React); vi.stubEnv('RESEND_API_KEY', 'test-only'); });
afterAll(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe('paid-date display', () => {
  it.each([true, false])('shows the recorded date with editable=%s', editable => {
    const html = renderToStaticMarkup(<InvoicePaidDateEditor invoiceId="inv" editable={editable} initialPaidAt={paidAt.toISOString()} />);
    expect(html).toContain('Paid on');
    expect(html.includes('Change date')).toBe(editable);
  });
});

describe.each(['PAID', 'OPEN'])('%s invoice', status => {
  const paid = status === 'PAID';
  it('renders payment instructions only when collecting payment on the public page', async () => {
    mock.find.mockResolvedValue({ ...invoice, status });
    const page = await InvoiceView({ params: Promise.resolve({ slug: invoice.shortCode }) });
    const html = renderToStaticMarkup(page as ReactElement);
    expect(html.includes('Payment Methods')).toBe(!paid);
    expect(html.includes('Pay by transfer &lt;reference&gt;')).toBe(!paid);
    expect(html.includes('zelle@example.invalid')).toBe(!paid);
    expect(html).toContain(paid ? '/p/receipt-test/pdf' : invoice.pdfUrl);
  });
  it('emails the correct payment details and PDF link', async () => {
    const { sendInvoiceEmail } = await import('@/lib/email');
    await sendInvoiceEmail({ ...invoice, status }, client, user);
    const payload = mock.send.mock.lastCall![0];
    expect(payload.html.includes('Payment Methods')).toBe(!paid);
    expect(payload.html.includes('Pay by transfer &lt;reference&gt;')).toBe(!paid);
    expect(payload.html.includes('zelle@example.invalid')).toBe(!paid);
    expect(payload.html).toContain(paid ? '/p/receipt-test/pdf' : invoice.pdfUrl);
    if (paid) expect(payload.html).toContain('Paid on ' + paidAt.toLocaleDateString());
    expect(payload.attachments).toHaveLength(1);
  });
});

it('renders separate, wrapping payment and portal buttons with a mobile stack rule', async () => {
  const { sendInvoiceEmail } = await import('@/lib/email');
  const seller = { ...user, company: { ...user.company, stripeAccountId: 'acct_test', stripePublishableKey: 'pk_test' } };
  await sendInvoiceEmail({ ...invoice, status: 'OPEN', client: { ...client, id: 'client' } }, client, seller);
  const { html } = mock.send.mock.lastCall![0];
  expect(html).toContain('@media only screen and (max-width:480px)');
  expect(html).toContain('.invoice-payment-action { display:block !important;');
  expect(html.match(/class="invoice-payment-action"/g)).toHaveLength(2);
  expect(html).toMatch(/invoice=invoice"[^>]*display:inline-block[^>]*>Pay Invoice Online<\/a>\s*<a[^>]*\/client\/test-portal"[^>]*>Access Client Portal<\/a>/);
});

it('places the online payment action first on the public invoice and invoice email', async () => {
  const seller = { ...user, company: {
    ...user.company,
    stripeAccountId: 'acct_test',
    stripePublishableKey: 'pk_test',
    mailToAddressEnabled: true,
  } };
  const openInvoice = { ...invoice, status: 'OPEN', user: seller };
  mock.find.mockResolvedValue(openInvoice);
  const page = await InvoiceView({ params: Promise.resolve({ slug: invoice.shortCode }) });
  const markup = renderToStaticMarkup(page as ReactElement);
  expect(markup).toMatch(/>Pay Invoice Online<.*>Venmo<.*>Zelle<.*>Check</);
  expect(markup.match(/>Pay Invoice Online</g)).toHaveLength(1);

  const { sendInvoiceEmail } = await import('@/lib/email');
  await sendInvoiceEmail(openInvoice, client, seller);
  const { html } = mock.send.mock.lastCall![0];
  expect(html).toMatch(/>Pay Invoice Online<[\s\S]*>VENMO:[\s\S]*>ZELLE:[\s\S]*>Check</);
});

it.each([
  { status: 'OPEN', sentCount: 0, email: client.email, manuallySentAt: null, action: 'Send to Client', canEmail: true },
  { status: 'OPEN', sentCount: 1, email: client.email, manuallySentAt: null, action: 'Resend to Client', canEmail: true },
  { status: 'VOID', sentCount: 0, email: client.email, manuallySentAt: null, action: null, canEmail: false },
  { status: 'REFUNDED', sentCount: 1, email: client.email, manuallySentAt: null, action: 'Resend to Client', canEmail: false },
  { status: 'OPEN', sentCount: 0, email: null, manuallySentAt: null, action: 'Send to Client', canEmail: false },
  { status: 'PAID', sentCount: 0, email: client.email, manuallySentAt: paidAt, action: 'Send to Client', canEmail: true },
])('shows appropriate invoice detail actions for $status, sent=$sentCount and email=$email', async ({ status, sentCount, email, manuallySentAt, action, canEmail }) => {
  mock.find.mockResolvedValue({ ...invoice, status, sentCount, manuallySentAt, payments: [], client: { ...client, email } });
  const page = await InvoiceDetailPage({ params: Promise.resolve({ id: invoice.id }) });
  const markup = renderToStaticMarkup(page as ReactElement);
  expect(markup).toContain('Permanently delete invoice');
  expect(markup.includes('Send email now')).toBe(canEmail);
  expect(markup.includes('>Sent manually</span>')).toBe(Boolean(manuallySentAt));
  expect(markup.includes('Mark as sent manually')).toBe(Boolean(action && !manuallySentAt));
  if (action) expect(markup).toContain('aria-label="' + action + '"');
  else expect(markup).not.toMatch(/aria-label="(?:Send|Resend) to Client"/);
});

it('reports a provider rejection when an invoice delivery must be recorded', async () => {
  mock.send.mockResolvedValueOnce({ error: { message: 'Provider rejected the message' } });
  const { sendInvoiceEmail } = await import('@/lib/email');
  await expect(sendInvoiceEmail({ ...invoice, status: 'OPEN' }, client, user, { requireDelivery: true }))
    .rejects.toThrow('Provider rejected the message');
});
