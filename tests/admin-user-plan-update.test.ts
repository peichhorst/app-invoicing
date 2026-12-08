import {beforeEach,describe,expect,it,vi} from 'vitest';
const state=vi.hoisted(()=>({role:'SUPERADMIN',findUnique:vi.fn(),update:vi.fn()}));
vi.mock('@/lib/auth',()=>({getCurrentUser:async()=>({id:'admin',role:state.role,companyId:'company'})}));
vi.mock('@/lib/prisma',()=>({default:{user:{findUnique:state.findUnique,update:state.update}}}));
import {PATCH} from '@/app/api/admin/users/[id]/route';
beforeEach(()=>{vi.clearAllMocks();state.role='SUPERADMIN';state.findUnique.mockResolvedValue({id:'owner',role:'OWNER',companyId:'company',stripeSubscriptionId:null});state.update.mockResolvedValue({});});
const request=()=>new Request('https://example.test/api/admin/users/owner',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({planTier:'PRO'})});
describe('manual Pro grants',()=>{
 it('grants permanent Pro without a Stripe subscription and clears old trial dates',async()=>{const response=await PATCH(request());expect(response.status).toBe(200);expect(state.update).toHaveBeenCalledWith({where:{id:'owner'},data:{planTier:'PRO',stripeSubscriptionId:'ADMIN_GRANTED:owner',proTrialEndsAt:null,proTrialReminderSent:false}});});
 it('does not replace a real Stripe subscription',async()=>{state.findUnique.mockResolvedValue({id:'owner',role:'OWNER',companyId:'company',stripeSubscriptionId:'sub_live'});expect((await PATCH(request())).status).toBe(409);expect(state.update).not.toHaveBeenCalled();});
 it('does not let workspace admins grant Pro',async()=>{state.role='ADMIN';expect((await PATCH(request())).status).toBe(403);expect(state.update).not.toHaveBeenCalled();});
});

it('changing an account email clears confirmation but saving the same email preserves it',async()=>{state.findUnique.mockResolvedValue({id:'owner',role:'OWNER',companyId:'company',email:'owner@example.invalid'});const edit=(email:string)=>new Request('https://example.test/api/admin/users/owner',{method:'PATCH',body:JSON.stringify({email})});expect((await PATCH(edit('owner@example.invalid'))).status).toBe(200);expect(state.update).toHaveBeenLastCalledWith({where:{id:'owner'},data:{email:'owner@example.invalid'}});expect((await PATCH(edit('new@example.invalid'))).status).toBe(200);expect(state.update).toHaveBeenLastCalledWith({where:{id:'owner'},data:{email:'new@example.invalid',isConfirmed:false,inviteToken:null,inviteTokenExpires:null}});});
