import { beforeEach, describe, expect, it, vi } from 'vitest';
const state=vi.hoisted(()=>({ role:'OWNER' as string|null, db:{ product:{findUnique:vi.fn(),findFirst:vi.fn(),update:vi.fn()},invoice:{updateMany:vi.fn()},recurringInvoice:{updateMany:vi.fn()} } }));
vi.mock('@/lib/auth',()=>({getCurrentUser:async()=>state.role?{id:'user',role:state.role}:null}));
vi.mock('@/lib/prisma',()=>({default:state.db}));
import { PATCH } from '@/app/api/admin/products/[id]/route';
const existing={id:'p',name:'Hosting',slug:'hosting',description:null,type:'ONE_TIME',status:'ACTIVE',unitAmount:1000,currency:'usd',interval:null,intervalCount:null,features:'["Backups, nightly"]',tags:'[]',sortOrder:0,stripeProductId:null,stripePriceId:null};
const request=(body:unknown)=>new Request('http://localhost/api/admin/products/p',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
beforeEach(()=>{vi.resetAllMocks();state.role='OWNER';state.db.product.findUnique.mockResolvedValue(existing);state.db.product.findFirst.mockResolvedValue(null);state.db.product.update.mockImplementation(async({data})=>({...existing,...data}));});
describe('product edit API',()=>{
 it.each(['OWNER','ADMIN','SUPERADMIN'])('allows %s to edit an existing product with nullable fields',async(role)=>{
  state.role=role;const response=await PATCH(request({name:'Updated hosting',description:'New description',unitAmount:2495}));
  expect(response.status).toBe(200);expect(await response.json()).toMatchObject({id:'p',unitAmount:2495,name:'Updated hosting',features:['Backups, nightly']});
  expect(state.db.product.update).toHaveBeenCalledWith(expect.objectContaining({where:{id:'p'},data:expect.objectContaining({stripeProductId:null,stripePriceId:null})}));
  expect(state.db.invoice.updateMany).not.toHaveBeenCalled();expect(state.db.recurringInvoice.updateMany).not.toHaveBeenCalled();
 });
 it.each(['USER',null])('rejects unauthorized role %s',async(role)=>{state.role=role;expect((await PATCH(request({unitAmount:10}))).status).toBe(403);expect(state.db.product.update).not.toHaveBeenCalled();});
 it('returns 404 for a missing product',async()=>{state.db.product.findUnique.mockResolvedValue(null);expect((await PATCH(request({name:'Missing'}))).status).toBe(404);});
 it('rejects invalid amounts without updating',async()=>{const response=await PATCH(request({unitAmount:-10}));expect(response.status).toBe(400);expect(state.db.product.update).not.toHaveBeenCalled();});
 it('uses a unique slug while keeping the stable product ID',async()=>{
  state.db.product.findFirst.mockResolvedValueOnce({id:'other'}).mockResolvedValue(null);
  const response=await PATCH(request({slug:'new-hosting'}));expect((await response.json()).slug).toBe('new-hosting-2');
  expect(state.db.product.findFirst).toHaveBeenCalledWith(expect.objectContaining({where:{slug:'new-hosting',NOT:{id:'p'}}}));
 });
 it('supports switching between one-time and subscription billing',async()=>{
  expect((await PATCH(request({type:'SUBSCRIPTION',interval:'MONTH',intervalCount:1}))).status).toBe(200);
  expect((await PATCH(request({type:'ONE_TIME',interval:null,intervalCount:null}))).status).toBe(200);
 });
});
