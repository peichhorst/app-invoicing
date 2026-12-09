import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, expect, it, vi } from 'vitest';
import { InvoiceStatus } from '@prisma/client';
import { InvoiceRowActions } from '@/app/dashboard/(with-shell)/invoices/InvoiceRowActions';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.stubGlobal('React', React);
afterAll(() => { vi.unstubAllGlobals(); });

const invoice = {
  id: 'invoice-1',
  invoiceNumber: 'INV-001',
  sentCount: 0,
  shortCode: 'public-1',
  status: InvoiceStatus.OPEN,
  client: { companyName: 'Studio', contactName: 'Casey', email: 'casey@example.invalid' },
};

it('keeps edit and send visible and puts delete last in the action disclosure', () => {
  const markup = renderToStaticMarkup(<InvoiceRowActions invoice={invoice} />);
  const [direct, disclosure] = markup.split('<details>');
  expect(direct).toContain('/dashboard/invoices/new?edit=invoice-1');
  expect(direct).toContain('aria-label="Send invoice"');
  expect(direct).toContain('aria-haspopup="dialog"');
  expect(direct).toContain('Send email now');
  expect(direct).toContain('Mark as sent manually');
  expect(disclosure).toMatch(/More actions.*Download PDF.*Public invoice.*Delete invoice<\/span><\/button><\/div><\/details>/);
});

it('keeps restore and deletion available for voided invoices', () => {
  const markup = renderToStaticMarkup(<InvoiceRowActions invoice={{ ...invoice, status: InvoiceStatus.VOID }} />);
  const [direct, disclosure] = markup.split('<details>');
  expect(direct).toMatch(/Restore|Unvoid/);
  expect(direct).not.toContain('Send invoice');
  expect(disclosure).toContain('Delete invoice');
  expect(disclosure).not.toContain('Download PDF');
});
