import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { ReactElement } from 'react';

const mock = vi.hoisted(() => ({ find: vi.fn(), send: vi.fn() }));
vi.mock('@/lib/prisma', () => ({ default: { invoice: { findFirst: mock.find } } }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock('resend', () => ({ Resend: class { emails = { send: mock.send }; } }));
vi.mock('@react-pdf/renderer', () => ({ renderToBuffer: async () => Buffer.from('mock attachment') }));
vi.mock('@/components/InvoicePDF', () => ({ InvoicePDF: () => null }));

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
