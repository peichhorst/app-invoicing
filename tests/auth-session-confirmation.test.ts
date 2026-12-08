import {beforeEach,expect,it,vi} from 'vitest';
const state=vi.hoisted(()=>({confirmed:false,trial:vi.fn()}));
vi.mock('next/headers',()=>({cookies:async()=>({get:()=>({value:'legacy-session'})})}));
vi.mock('@/lib/prisma',()=>({default:{session:{findUnique:async()=>({userId:'user1',expiresAt:new Date('2099-01-01')})},user:{findUnique:async()=>({id:'user1',email:'user@example.invalid',isConfirmed:state.confirmed})}}}));
vi.mock('@/lib/plan',()=>({ensureTrialState:state.trial}));
import {getCurrentUser} from '@/lib/auth';
beforeEach(()=>{vi.clearAllMocks();state.confirmed=false;state.trial.mockImplementation(async user=>user);});
it('rejects legacy sessions for unconfirmed accounts before evaluating paid access',async()=>{expect(await getCurrentUser()).toBeNull();expect(state.trial).not.toHaveBeenCalled();});
it('retains confirmed account sessions',async()=>{state.confirmed=true;expect(await getCurrentUser()).toMatchObject({id:'user1',isConfirmed:true});});
