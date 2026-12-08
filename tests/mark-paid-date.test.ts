import { beforeEach, describe, expect, it, vi } from 'vitest';
const state=vi.hoisted(()=>({user:{id:'u',role:'OWNER',companyId:'c'} as any,db:{invoice:{findFirst:vi.fn(),findUnique:vi.fn(),update:vi.fn()},payment:{findFirst:vi.fn(),create:vi.fn(),update:vi.fn(),aggregate:vi.fn()},recurringInvoice:{updateMany:vi.fn()},$transaction:vi.fn()}}));
vi.mock('@/lib/prisma',()=>({default:state.db}));
vi.mock('@/lib/auth',()=>({getCurrentUser:async()=>state.user}));
vi.mock('@/lib/email',()=>({sendInvoiceEmail:async()=>undefined}));
import { POST } from '@/app/api/invoices/[id]/mark-paid/route';
const invoice={id:'inv',userId:'u',clientId:'client',total:100,amountPaid:0,currency:'USD',status:'OPEN',paidAt:null,items:[],client:{id:'client'},user:{id:'u',company:{}},issueDate:new Date(),dueDate:null,recurringParentId:'series'};
const context={params:Promise.resolve({id:'inv'})};
const request=(body:unknown)=>new Request('http://localhost/api/invoices/inv/mark-paid',{method:'POST',body:JSON.stringify(body)});
beforeEach(()=>{vi.resetAllMocks();state.user={id:'u',role:'OWNER',companyId:'c'};state.db.invoice.findFirst.mockResolvedValue(invoice);state.db.invoice.findUnique.mockResolvedValue(invoice);state.db.invoice.update.mockImplementation(async({data})=>({...invoice,...data}));state.db.payment.findFirst.mockResolvedValue(null);state.db.payment.aggregate.mockResolvedValue({_sum:{amount:100,refundedAmount:0}});state.db.$transaction.mockImplementation(async(fn)=>fn(state.db));});
describe('manual payment paid date',()=>{
 it('records selected date on payment, invoice and recurring activation atomically',async()=>{const date=new Date('2026-11-20T20:00:00Z');const response=await POST(request({paymentMethod:'check',paidAt:date.toISOString()}),context);expect(response.status).toBe(200);expect(state.db.payment.create).toHaveBeenCalledWith({data:expect.objectContaining({paidAt:date,metadata:{manualPaymentMethod:'check',manualPaymentMethodOther:null}})});expect(state.db.invoice.update).toHaveBeenCalledWith({where:{id:'inv'},data:expect.objectContaining({paidAt:date,status:'PAID'})});expect(state.db.recurringInvoice.updateMany).toHaveBeenCalledWith(expect.objectContaining({data:{status:'ACTIVE',firstPaidAt:date}}));});
 it('rejects malformed dates before database writes',async()=>{expect((await POST(request({paymentMethod:'zelle',paidAt:'2026-02-30'}),context)).status).toBe(400);expect(state.db.$transaction).not.toHaveBeenCalled();});
 it('preserves the date when marking an already paid invoice again',async()=>{state.db.invoice.findFirst.mockResolvedValue({...invoice,status:'PAID',paidAt:new Date('2026-11-10T12:00:00Z')});const response=await POST(request({paymentMethod:'venmo',paidAt:'2026-11-20'}),context);expect(await response.json()).toMatchObject({paidAt:'2026-11-10T12:00:00.000Z'});expect(state.db.$transaction).not.toHaveBeenCalled();});
});
