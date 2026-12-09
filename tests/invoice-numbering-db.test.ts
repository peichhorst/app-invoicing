import { randomUUID } from 'node:crypto';
import { config } from 'dotenv';
import { NextRequest } from 'next/server';
import { expect, it, vi } from 'vitest';

const { getCurrentUser } = vi.hoisted(() => ({ getCurrentUser: vi.fn() }));
vi.mock('@/lib/auth', () => ({ getCurrentUser }));
vi.mock('@/lib/email', () => ({ sendInvoiceEmail: vi.fn(async () => undefined) }));

it.runIf(process.env.RUN_INVOICE_DB_TESTS === '1')(
  'allocates distinct invoice numbers across draft, proposal, and contract creation',
  async () => {
    config({ path: '.env.local', quiet: true });
    const url = new URL(process.env.DATABASE_URL ?? '');
    if (!['localhost', '127.0.0.1'].includes(url.hostname) || url.pathname !== '/clientwave_dev') {
      throw new Error('Invoice DB tests require the local clientwave_dev database.');
    }

    const { default: prisma } = await import('@/lib/prisma');
    const { createInvoice } = await import('@/services/InvoiceService');
    const { createInvoiceAction } = await import('@/app/dashboard/(with-shell)/invoices/new/actions');
    const { POST: completeProposal } = await import('@/app/api/proposals/[id]/complete/route');
    const { POST: convertContract } = await import('@/app/api/contracts/[id]/generate-invoice/route');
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
      // Seven existing invoices make the old count-based allocator try 8 through 12.
      for (let sequence = 8; sequence <= 12; sequence += 1) {
        await createInvoice({ ...manual, invoiceNumber: `INV-${String(sequence).padStart(4, '0')}` });
      }
      await createInvoice({ ...manual, invoiceNumber: 'INV-9999' });
      await createInvoice({ ...manual, invoiceNumber: 'CUSTOM-123' });

      const draft = { clientId: client.id, issueDate: '2026-12-08', status: 'DRAFT' as const, items };
      expect((await createInvoiceAction(draft)).invoiceNumber).toBe('INV-10000');
      expect((await createInvoiceAction(draft)).invoiceNumber).toBe('INV-10001');
      const concurrent = await Promise.all([createInvoiceAction(draft), createInvoiceAction(draft)]);
      expect(concurrent.map(({ invoiceNumber }) => invoiceNumber).sort()).toEqual(['INV-10002', 'INV-10003']);
      await expect(createInvoice({ ...manual, invoiceNumber: 'CUSTOM-123' })).rejects.toThrow('already in use');

      const source = { userId: owner.id, clientId: client.id, title: name };
      const proposal = await prisma.proposal.create({
        data: { ...source, status: 'SIGNED', total: 10, lineItems: [{ description: name, quantity: 1, rate: 10, amount: 10 }] },
      });
      const contract = await prisma.contract.create({
        data: { ...source, status: 'signed', terms: 'Invoice numbering test' },
      });
      const results = await Promise.all([
        completeProposal(new Request('http://localhost'), { params: Promise.resolve({ id: proposal.id }) }),
        convertContract(new NextRequest('http://localhost'), { params: Promise.resolve({ id: contract.id }) }),
      ]);
      expect(results.map(({ status }) => status)).toEqual([200, 200]);
      const converted = await Promise.all(results.map((response) => response.json()));
      expect(converted.map(({ invoiceNumber }) => invoiceNumber).sort()).toEqual(['INV-10004', 'INV-10005']);
      expect((await prisma.proposal.findUniqueOrThrow({ where: { id: proposal.id } })).invoiceId).toBe(converted[0].invoiceId);
      expect((await prisma.contract.findUniqueOrThrow({ where: { id: contract.id } })).status).toBe('completed');
    } finally {
      await prisma.invoice.deleteMany({ where: { userId: owner.id } });
      await prisma.company.deleteMany({ where: { ownerId: owner.id } });
      await prisma.user.deleteMany({ where: { id: owner.id } });
      await prisma.$disconnect();
    }
  },
  30_000,
);
