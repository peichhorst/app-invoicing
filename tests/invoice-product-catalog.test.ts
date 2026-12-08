import {beforeEach,describe,it,expect,vi} from 'vitest';
const state=vi.hoisted(()=>({user:{id:'u'} as any,findMany:vi.fn()}));
vi.mock('@/lib/auth',()=>({getCurrentUser:async()=>state.user}));vi.mock('@/lib/prisma',()=>({default:{product:{findMany:state.findMany}}}));
import {GET} from '@/app/api/invoice-products/route';
beforeEach(()=>{vi.resetAllMocks();state.user={id:'u'};});
describe('invoice catalog metadata',()=>{
 it('returns billing type and interval for filtering and schedule prefill',async()=>{const product={id:'p',name:'Hosting',description:null,unitAmount:1995,currency:'usd',type:'SUBSCRIPTION',interval:'MONTH',intervalCount:1,stripePriceId:'private-id'};state.findMany.mockResolvedValue([product]);const response=await GET();expect(await response.json()).toEqual([{id:'p',name:'Hosting',description:null,unitAmount:1995,currency:'usd',type:'SUBSCRIPTION',interval:'MONTH',intervalCount:1}]);expect(state.findMany).toHaveBeenCalledWith(expect.objectContaining({where:{status:'ACTIVE',currency:{equals:'usd',mode:'insensitive'}}}));});
 it('returns an empty catalog without placeholder products',async()=>{state.findMany.mockResolvedValue([]);expect(await (await GET()).json()).toEqual([]);});
 it('requires authentication',async()=>{state.user=null;expect((await GET()).status).toBe(401);expect(state.findMany).not.toHaveBeenCalled();});
});
