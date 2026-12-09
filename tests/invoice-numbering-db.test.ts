import { randomUUID } from 'node:crypto';
import { config } from 'dotenv';
import { expect, it, vi } from 'vitest';

const { getCurrentUser } = vi.hoisted(() => ({ getCurrentUser: vi.fn() }));
vi.mock('@/lib/auth', () => ({ getCurrentUser }));

it.runIf(process.env.RUN_INVOICE_DB_TESTS === '1')(
  'allocates distinct invoice numbers after gaps and during concurrent draft creation',
  async () => {
    config({ path: '.env.local', quiet: true });
    const url = new URL(process.env.DATABASE_URL ?? '');
    if (!['localhost', '127.0.0.1'].includes(url.hostname) || url.pathname !== '/clientwave_dev') {
      throw new Error('Invoice DB tests require the local clientwave_dev database.');
    }

    const { default: prisma } = await import('@/lib/prisma');
    const { createInvoice } = await import('@/services/InvoiceService');
    const { createInvoiceAction } = await import('@/app/dashboard/(with-shell)/invoices/new/actions');
    const name = `audit-invoice-${randomUUID()}`;
    const owner = await prisma.user.create({
      data: { name, email: `${name}@example.invalid`, password: 'not-a-login', role: 'OWNER' },
    });

    try {
      const company = await prisma.company.create({ data: { name, ownerId: owner.id } });
      await prisma.user.update({ where: { id: owner.id }, data: { companyId: company.id } });
      getCurrentUser.mockResolvedValue({ ...owner, companyId: company.id });
      const client = await prisma.client.create({ data: { companyId: company.id, companyName: name } });
      const items = [{ name, description: name, quantity: 1, unitPrice: 10, taxRate: 0 }];
      const manual = { userId: owner.id, clientId: client.id, issueDate: new Date(), items, sendEmail: false };
      await createInvoice({ ...manual, invoiceNumber: 'INV-9999' });
      await createInvoice({ ...manual, invoiceNumber: 'CUSTOM-123' });

      const draft = { clientId: client.id, issueDate: '2026-12-08', status: 'DRAFT' as const, items };
      expect((await createInvoiceAction(draft)).invoiceNumber).toBe('INV-10000');
      expect((await createInvoiceAction(draft)).invoiceNumber).toBe('INV-10001');
      const concurrent = await Promise.all([createInvoiceAction(draft), createInvoiceAction(draft)]);
      expect(concurrent.map(({ invoiceNumber }) => invoiceNumber).sort()).toEqual(['INV-10002', 'INV-10003']);
      await expect(createInvoice({ ...manual, invoiceNumber: 'CUSTOM-123' })).rejects.toThrow('already in use');
    } finally {
      await prisma.invoice.deleteMany({ where: { userId: owner.id } });
      await prisma.company.deleteMany({ where: { ownerId: owner.id } });
      await prisma.user.deleteMany({ where: { id: owner.id } });
      await prisma.$disconnect();
    }
  },
  30_000,
);
