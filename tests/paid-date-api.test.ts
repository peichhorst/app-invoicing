import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
const state=vi.hoisted(()=>({user:{id:'owner',role:'OWNER',companyId:'company'} as any,db:{invoice:{findUnique:vi.fn(),update:vi.fn()},payment:{findFirst:vi.fn(),update:vi.fn()},$transaction:vi.fn()}}));
vi.mock('@/lib/prisma',()=>({default:state.db}));
vi.mock('@/lib/auth',()=>({getCurrentUser:async()=>state.user}));
vi.mock('@react-pdf/renderer',()=>({renderToBuffer:vi.fn()}));
vi.mock('@/components/InvoicePDF',()=>({InvoicePDF:()=>null}));
vi.mock('@/lib/cloudinary',()=>({uploadToCloudinary:vi.fn(),generatePublicId:vi.fn()}));
import { PATCH } from '@/app/api/invoices/[id]/paid-date/route';
const invoice={id:'inv',userId:'owner',status:'PAID',user:{id:'owner',companyId:'company'}};
const request=(paidAt:unknown)=>new NextRequest('http://localhost/api/invoices/inv/paid-date',{method:'PATCH',body:JSON.stringify({paidAt})});
const context={params:Promise.resolve({id:'inv'})};
beforeEach(()=>{vi.resetAllMocks();state.user={id:'owner',role:'OWNER',companyId:'company'};state.db.invoice.findUnique.mockResolvedValueOnce(invoice).mockResolvedValue(null);state.db.invoice.update.mockImplementation(async({data})=>({...invoice,...data}));state.db.$transaction.mockImplementation(async(fn)=>fn(state.db));state.db.payment.findFirst.mockResolvedValue({id:'pay',provider:'manual'});});
describe('paid date edits',()=>{
 it('updates invoice and manual payment together',async()=>{const response=await PATCH(request('2026-11-20'),context);expect(response.status).toBe(200);const date=new Date('2026-11-20T12:00:00Z');expect(state.db.payment.update).toHaveBeenCalledWith({where:{id:'pay'},data:{paidAt:date}});expect(state.db.invoice.update).toHaveBeenCalledWith({where:{id:'inv',status:'PAID'},data:{paidAt:date}});});
 it.each([{id:'pay',provider:'stripe'}, null])('rejects online or unrecorded payments before any write',async payment=>{
   state.db.payment.findFirst.mockResolvedValue(payment);
   expect((await PATCH(request('2026-11-20'),context)).status).toBe(409);
   expect(state.db.invoice.update).not.toHaveBeenCalled();
   expect(state.db.payment.update).not.toHaveBeenCalled();
   expect(state.db.invoice.findUnique).toHaveBeenCalledTimes(1);
 });
 it('rejects invalid calendar dates before writes',async()=>{expect((await PATCH(request('2026-02-30'),context)).status).toBe(400);expect(state.db.$transaction).not.toHaveBeenCalled();});
 it('rejects unpaid invoices',async()=>{state.db.invoice.findUnique.mockReset().mockResolvedValue({...invoice,status:'OPEN'});expect((await PATCH(request('2026-11-20'),context)).status).toBe(400);expect(state.db.$transaction).not.toHaveBeenCalled();});
 it('rejects another company',async()=>{state.user={id:'outsider',role:'ADMIN',companyId:'elsewhere'};expect((await PATCH(request('2026-11-20'),context)).status).toBe(403);expect(state.db.$transaction).not.toHaveBeenCalled();});
 it('requires authentication',async()=>{state.user=null;expect((await PATCH(request('2026-11-20'),context)).status).toBe(401);});
});
