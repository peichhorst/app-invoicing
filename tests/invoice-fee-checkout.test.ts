import { beforeEach, describe, expect, it, vi } from 'vitest';
const state=vi.hoisted(()=>({db:{invoice:{findUnique:vi.fn()},user:{findUnique:vi.fn()},company:{findUnique:vi.fn()},recurringInvoice:{findUnique:vi.fn()}}}));
vi.mock('@/lib/prisma',()=>({default:state.db}));
vi.mock('@/lib/auth',()=>({getCurrentUser:vi.fn().mockResolvedValue(null)}));
vi.mock('@/lib/stripe',()=>({stripe:{}}));
import { GET } from '@/app/api/payments/config/route';
beforeEach(()=>{vi.resetAllMocks();state.db.user.findUnique.mockResolvedValue({id:'u',companyId:'c'});state.db.company.findUnique.mockResolvedValue({stripePublishableKey:'pk_test_mock',stripeAccountId:'acct_mock',stripeFeeResponsibility:'business_absorbs'});});
describe('authoritative checkout fee overrides',()=>{
 it.each([['client_pays','business_absorbs','false',true],['business_absorbs','client_pays','true',false]])('uses saved %s over workspace %s and client flag %s',async(saved,company,flag,expected)=>{state.db.invoice.findUnique.mockResolvedValue({id:'inv',userId:'u',total:100,status:'OPEN',stripeFeeResponsibility:saved,recurringParentId:'series',items:[{unitPrice:100,quantity:1,taxRate:0,total:100}]});state.db.company.findUnique.mockResolvedValue({stripePublishableKey:'pk_test_mock',stripeAccountId:'acct_mock',stripeFeeResponsibility:company});const response=await GET(new Request(`http://localhost/api/payments/config?invoice=inv&applyStripeFee=${flag}`));expect(response.status).toBe(200);expect(await response.json()).toMatchObject({applyStripeFee:expected,stripeFeeResponsibility:saved});expect(state.db.recurringInvoice.findUnique).not.toHaveBeenCalled();});
});
