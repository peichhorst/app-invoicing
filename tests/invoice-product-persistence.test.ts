import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  user: { id: 'owner', role: 'OWNER', companyId: 'company' },
  db: {
    client: { findFirst: vi.fn(), findUnique: vi.fn() },
    invoice: { findFirst: vi.fn(), update: vi.fn() },
    recurringInvoice: { updateMany: vi.fn(), create: vi.fn() },
    product: { findMany: vi.fn() },
    $transaction: vi.fn(),
  },
  createInvoice: vi.fn(), createRecurringInvoice: vi.fn(), createRecurringInvoiceSchedule: vi.fn(),
}));
vi.mock('@/lib/prisma', () => ({ default: mocks.db }));
vi.mock('@/lib/auth', () => ({ getCurrentUser: vi.fn(async () => mocks.user) }));
vi.mock('@/lib/client-scope', () => ({ clientVisibilityWhere: () => ({ companyId: 'company' }) }));
vi.mock('@/lib/plan', () => ({ describePlan: () => ({ effectiveTier: 'PRO' }) }));
vi.mock('@/lib/shortcodes', () => ({ generateUniqueShortCode: async () => 'short' }));
vi.mock('@/lib/email', () => ({ sendInvoiceEmail: vi.fn() }));
vi.mock('@/services/InvoiceService', () => ({ createInvoice: mocks.createInvoice }));
vi.mock('@/services/SubscriptionService', () => ({ createRecurringInvoice: mocks.createRecurringInvoice, createRecurringInvoiceSchedule: mocks.createRecurringInvoiceSchedule }));
import { POST } from '@/app/api/invoices/route';
import { PUT } from '@/app/api/invoices/[id]/route';
import { createInvoiceAction } from '@/app/dashboard/(with-shell)/invoices/new/actions';

const item = { productId: 'hosting', description: 'Hosting', quantity: 2, unitPrice: 19.95, taxRate: 7.5 };
const body = { clientId: 'client', title: 'Hosting', issueDate: '2026-11-24', items: [item], recurring: true, recurringInterval: 'month', nextOccurrence: '2026-12-24', sendEmail: false };
const existing = { recurringInterval:'month', items:[{productId:'hosting'}], id: 'invoice', userId: 'owner', clientId: 'client', recurring: true, recurringParentId: 'series', status: 'OPEN', shortCode: 'short', sentCount: 0 };
const request = (payload: unknown) => new Request('http://localhost/api/invoices/invoice', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });

beforeEach(() => {
  vi.clearAllMocks();
  mocks.db.client.findFirst.mockResolvedValue({ id: 'client' });
  mocks.db.client.findUnique.mockResolvedValue({ id: 'client', companyId: 'company', assignedToId: 'owner' });
  mocks.db.invoice.findFirst.mockResolvedValue(existing);
  mocks.db.invoice.update.mockResolvedValue({ ...existing, total: 42.89, currency: 'USD' });
  mocks.db.product.findMany.mockResolvedValue([{ id: 'hosting', currency: 'usd', type: 'SUBSCRIPTION', interval: 'MONTH', intervalCount: 1 }]);
  mocks.db.$transaction.mockImplementation(async (callback) => callback(mocks.db));
  mocks.createInvoice.mockResolvedValue({ id: 'invoice', invoiceNumber: 'INV-1', total: 42.89, currency: 'USD' });
  mocks.createRecurringInvoice.mockResolvedValue({ recurringInvoice: { id: 'series' } });
  mocks.createRecurringInvoiceSchedule.mockResolvedValue({ id: 'series' });
});

describe('product links through invoice save paths', () => {
  it('keeps the product ID when saving without sending, and links the recurring schedule', async () => {
    await createInvoiceAction({ ...body, status: 'OPEN' } as Parameters<typeof createInvoiceAction>[0]);
    expect(mocks.createInvoice).toHaveBeenCalledWith(expect.objectContaining({ items: [expect.objectContaining(item)] }));
    expect(mocks.createRecurringInvoice).toHaveBeenCalledWith(expect.objectContaining({ items: [expect.objectContaining({ productId: 'hosting', quantity: 2 })] }));
    expect(mocks.db.invoice.update).toHaveBeenCalledWith({ where: { id: 'invoice' }, data: { recurringParentId: 'series' } });
  });
  it('keeps product IDs and full recurring lines through the send API', async () => {
    expect((await POST(request(body))).status).toBe(201);
    expect(mocks.createInvoice).toHaveBeenCalledWith(expect.objectContaining({ items: [expect.objectContaining(item)] }));
    expect(mocks.createRecurringInvoiceSchedule).toHaveBeenCalledWith(expect.objectContaining({ items: [expect.objectContaining(item)] }));
  });
  it('preserves product links and tax when editing one invoice without changing future charges', async () => {
    const response = await PUT(request(body) as Parameters<typeof PUT>[0], { params: Promise.resolve({ id: 'invoice' }) });
    expect(response.status).toBe(200);
    expect(mocks.db.invoice.update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ total: 42.89, taxAmount: 2.99, items: { deleteMany: {}, create: [expect.objectContaining({ productId: 'hosting', taxRate: 7.5, total: 42.89 })] } }) }));
    expect(mocks.db.recurringInvoice.updateMany).not.toHaveBeenCalled();
  });
  it('updates future recurring lines and amount only with explicit opt in', async () => {
    const response = await PUT(request({ ...body, applyToRecurring: true }) as Parameters<typeof PUT>[0], { params: Promise.resolve({ id: 'invoice' }) });
    expect(response.status).toBe(200);
    expect(mocks.db.$transaction).toHaveBeenCalledTimes(1);
    expect(mocks.db.recurringInvoice.updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'series', userId: 'owner' }, data: expect.objectContaining({ amount: 42.89, items: [expect.objectContaining(item)] }) }));
  });
  it('creates a product-backed schedule when enabling recurrence on an existing one-time invoice', async () => {
    mocks.db.invoice.findFirst.mockResolvedValue({ ...existing, recurring: false, recurringParentId: null });
    mocks.db.invoice.update.mockResolvedValue({ ...existing, recurringParentId: null, recurringInterval: 'month', nextOccurrence: new Date('2026-12-24'), total: 42.89, currency: 'USD' });
    mocks.db.recurringInvoice.create.mockResolvedValue({ id: 'new-series' });
    const response = await PUT(request(body) as Parameters<typeof PUT>[0], { params: Promise.resolve({ id: 'invoice' }) });
    expect(response.status).toBe(200);
    expect(mocks.db.recurringInvoice.create).toHaveBeenCalledWith({ data: expect.objectContaining({ status: 'PENDING', amount: 42.89, items: [expect.objectContaining(item)] }) });
    expect(mocks.db.invoice.update).toHaveBeenCalledWith({ where: { id: 'invoice' }, data: { recurringParentId: 'new-series' } });
  });
  it('rejects a broken product link before deleting or replacing existing items', async () => {
    mocks.db.product.findMany.mockResolvedValue([]);
    const response = await PUT(request(body) as Parameters<typeof PUT>[0], { params: Promise.resolve({ id: 'invoice' }) });
    expect(response.status).toBe(400);
    expect(mocks.db.invoice.update).not.toHaveBeenCalled();
  });
});

describe('invoice fee save paths',()=>{
 it('passes an explicit override through invoice creation',async()=>{expect((await POST(request({...body,recurring:true,stripeFeeResponsibility:'client_pays'}))).status).toBe(201);expect(mocks.createInvoice).toHaveBeenCalledWith(expect.objectContaining({stripeFeeResponsibility:'client_pays'}));});
 it('preserves a saved fee mode on unrelated edits',async()=>{mocks.db.invoice.findFirst.mockResolvedValue({...existing,stripeFeeResponsibility:'client_pays'});expect((await PUT(request(body) as any,{params:Promise.resolve({id:'invoice'})})).status).toBe(200);expect(mocks.db.invoice.update).toHaveBeenCalledWith(expect.objectContaining({data:expect.objectContaining({stripeFeeResponsibility:'client_pays'})}));expect(mocks.db.recurringInvoice.updateMany).not.toHaveBeenCalled();});
 it('applies fee changes to future recurring invoices only when opted in',async()=>{expect((await PUT(request({...body,stripeFeeResponsibility:'client_pays',applyToRecurring:true}) as any,{params:Promise.resolve({id:'invoice'})})).status).toBe(200);expect(mocks.db.recurringInvoice.updateMany).toHaveBeenCalledWith(expect.objectContaining({data:expect.objectContaining({stripeFeeResponsibility:'client_pays'})}));});
 it('rejects invalid fee overrides before writing',async()=>{expect((await PUT(request({...body,stripeFeeResponsibility:'invalid'}) as any,{params:Promise.resolve({id:'invoice'})})).status).toBe(400);expect(mocks.db.invoice.update).not.toHaveBeenCalled();});
});

describe('product billing type enforcement at save boundaries',()=>{
 it('rejects a subscription product on a new one-time invoice before creating anything',async()=>{const response=await POST(request({...body,recurring:false}));expect(response.status).toBe(400);expect(mocks.createInvoice).not.toHaveBeenCalled();});
 it('rejects a one-time product on a new recurring invoice in both save paths',async()=>{mocks.db.product.findMany.mockResolvedValue([{id:'hosting',currency:'usd',type:'ONE_TIME'}]);expect((await POST(request(body))).status).toBe(400);await expect(createInvoiceAction({...body,status:'OPEN'} as any)).rejects.toThrow('subscription products');expect(mocks.createInvoice).not.toHaveBeenCalled();});
 it('rejects changing a subscription invoice to one-time while keeping its product',async()=>{expect((await PUT(request({...body,recurring:false}) as any,{params:Promise.resolve({id:'invoice'})})).status).toBe(400);expect(mocks.db.invoice.update).not.toHaveBeenCalled();});
 it('rejects changed cadence before replacing invoice items',async()=>{expect((await PUT(request({...body,recurringInterval:'year'}) as any,{params:Promise.resolve({id:'invoice'})})).status).toBe(400);expect(mocks.db.$transaction).not.toHaveBeenCalled();});
});

it('updates the future series cadence only with explicit opt in',async()=>{
 mocks.db.product.findMany.mockResolvedValue([{id:'yearly',currency:'usd',type:'SUBSCRIPTION',interval:'YEAR',intervalCount:1}]);
 const changed={...body,items:[{...item,productId:'yearly'}],recurringInterval:'year',applyToRecurring:true};
 expect((await PUT(request(changed) as any,{params:Promise.resolve({id:'invoice'})})).status).toBe(200);
 expect(mocks.db.recurringInvoice.updateMany).toHaveBeenCalledWith(expect.objectContaining({data:expect.objectContaining({interval:'year',nextSendDate:expect.any(Date)})}));
 expect(mocks.db.recurringInvoice.updateMany.mock.calls[0][0].data.nextSendDate.getTime()).toBeGreaterThan(Date.now());
});
