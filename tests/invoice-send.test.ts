import { beforeEach, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/invoices/[id]/resend/route';

const mock = vi.hoisted(() => ({
  find: vi.fn(), update: vi.fn(), updateMany: vi.fn(), transaction: vi.fn(), mail: vi.fn(),
}));
vi.mock('@/lib/auth', () => ({ getCurrentUser: async () => ({ id: 'owner', role: 'OWNER', companyId: 'workspace' }) }));
vi.mock('@/lib/prisma', () => ({ default: {
  invoice: { findFirst: mock.find, update: mock.update, updateMany: mock.updateMany },
  $transaction: mock.transaction,
} }));
vi.mock('@/lib/email', () => ({ sendInvoiceEmail: mock.mail }));

const invoice = {
  id: 'invoice-1', invoiceNumber: 'INV-001', status: 'OVERDUE', shortCode: 'public-1',
  sentCount: 0, manuallySentAt: null, client: { email: 'client@example.invalid' },
  user: { id: 'owner' }, items: [],
};

function submit(mode: string) {
  return POST(new Request('http://localhost/api/invoices/invoice-1/resend', {
    method: 'POST', body: JSON.stringify({ mode }),
  }), { params: Promise.resolve({ id: invoice.id }) });
}

beforeEach(() => {
  vi.resetAllMocks();
  mock.find.mockResolvedValue(invoice);
  mock.updateMany.mockResolvedValue({ count: 1 });
});

it('marks manual delivery without sending mail or changing the payment status or email count', async () => {
  mock.find.mockResolvedValue({ ...invoice, client: null });
  expect((await submit('manual')).status).toBe(200);
  expect(mock.updateMany).toHaveBeenCalledWith({
    where: { id: invoice.id, user: { companyId: 'workspace' }, status: { not: 'VOID' }, manuallySentAt: null },
    data: { manuallySentAt: expect.any(Date) },
  });
  expect(mock.mail).not.toHaveBeenCalled();
  expect(mock.update).not.toHaveBeenCalled();
});

it('preserves the first manual delivery timestamp on retry', async () => {
  mock.find.mockResolvedValue({ ...invoice, manuallySentAt: new Date() });
  expect((await submit('manual')).status).toBe(200);
  expect(mock.updateMany).not.toHaveBeenCalled();
});

it('scopes the invoice lookup and refuses a voided or unavailable invoice', async () => {
  mock.find.mockResolvedValueOnce(null).mockResolvedValueOnce({ ...invoice, status: 'VOID' });
  expect((await submit('manual')).status).toBe(404);
  expect((await submit('manual')).status).toBe(409);
  expect(mock.find).toHaveBeenCalledWith(expect.objectContaining({ where: { id: invoice.id, user: { companyId: 'workspace' } } }));
  expect(mock.updateMany).not.toHaveBeenCalled();
});

it('records a successful email send without overwriting an overdue or paid status', async () => {
  expect((await submit('original')).status).toBe(200);
  expect(mock.mail).toHaveBeenCalledWith(expect.objectContaining({ status: 'OVERDUE' }), invoice.client, invoice.user, { requireDelivery: true });
  expect(mock.update).toHaveBeenCalledWith({ where: { id: invoice.id }, data: { sentCount: { increment: 1 } } });
  expect(mock.updateMany).toHaveBeenCalledWith({ where: { id: invoice.id, status: 'DRAFT' }, data: { status: 'OPEN' } });
});

it('does not increment the email count when delivery fails', async () => {
  mock.mail.mockRejectedValue(new Error('Delivery unavailable'));
  expect((await submit('original')).status).toBe(500);
  expect(mock.update).not.toHaveBeenCalled();
  expect(mock.updateMany).not.toHaveBeenCalled();
});
