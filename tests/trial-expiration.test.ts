import {beforeEach,describe,it,expect,vi} from 'vitest';
const db=vi.hoisted(()=>({user:{findMany:vi.fn(),updateMany:vi.fn()},client:{updateMany:vi.fn()}}));
vi.mock('@/lib/prisma',()=>({default:db}));
import {expireProTrials} from '@/services/trial-expiration';
import {getTrialWindow,TRIAL_LENGTH_MS,TRIAL_GRACE_LENGTH_MS} from '@/lib/trial-policy';
const now=Date.parse('2026-11-25T12:00:00Z');
beforeEach(()=>{vi.clearAllMocks();db.user.updateMany.mockResolvedValue({count:1});});
describe('trial deadline policy',()=>{
 it('uses exact trial/grace boundaries',()=>{const end=new Date(now);expect(getTrialWindow({proTrialEndsAt:end},now-1).phase).toBe('active');expect(getTrialWindow({proTrialEndsAt:end},now).phase).toBe('grace');expect(getTrialWindow({proTrialEndsAt:end},now+TRIAL_GRACE_LENGTH_MS).phase).toBe('expired');});
 it('derives a missing deadline from registration without restarting the trial',()=>{const registered=new Date(now-100*86400000);const window=getTrialWindow({createdAt:registered},now);expect(window.phase).toBe('expired');expect(window.trialEndsAt?.getTime()).toBe(registered.getTime()+TRIAL_LENGTH_MS);expect(getTrialWindow({createdAt:'invalid'},now).phase).toBe('invalid');});
});
describe('automatic expired trial maintenance',()=>{
 it('expires old and dirty legacy trial labels while preserving the original deadline',async()=>{const end=new Date(now-10*86400000),createdAt=new Date(now-100*86400000);db.user.findMany.mockResolvedValue([{id:'old',planTier:'PRO_TRIAL',proTrialEndsAt:end,createdAt,stripeSubscriptionId:null},{id:'legacy',planTier:'PRO_TRIAL\r\n',proTrialEndsAt:null,createdAt,stripeSubscriptionId:null}]);expect(await expireProTrials({now})).toEqual({scanned:2,expired:2});expect(db.user.updateMany).toHaveBeenCalledWith({where:{id:'old',planTier:'PRO_TRIAL',proTrialEndsAt:end,stripeSubscriptionId:null},data:{planTier:'FREE',proTrialEndsAt:end,proTrialReminderSent:false}});expect(db.user.updateMany.mock.calls[1][0].data.proTrialEndsAt.getTime()).toBe(createdAt.getTime()+TRIAL_LENGTH_MS);expect(db.client.updateMany).not.toHaveBeenCalled();});
 it('does not expire future trials, grace periods, paid links or manual grants',async()=>{db.user.findMany.mockResolvedValue([{id:'future',planTier:'PRO_TRIAL',proTrialEndsAt:new Date(now+1)},{id:'grace',planTier:'PRO_TRIAL',proTrialEndsAt:new Date(now-1)},{id:'stripe',planTier:'PRO_TRIAL',proTrialEndsAt:new Date(0),stripeSubscriptionId:'sub_active'},{id:'manual',planTier:'PRO_TRIAL',proTrialEndsAt:new Date(0),stripeSubscriptionId:'ADMIN_GRANTED:manual'},{id:'pro',planTier:'PRO',proTrialEndsAt:new Date(0)}]);expect((await expireProTrials({now})).expired).toBe(0);expect(db.user.updateMany).not.toHaveBeenCalled();});
 it('uses an atomic deadline/subscription guard when an administrator extends or upgrades a trial',async()=>{const end=new Date(0);db.user.findMany.mockResolvedValue([{id:'race',planTier:'PRO_TRIAL',proTrialEndsAt:end}]);db.user.updateMany.mockResolvedValue({count:0});expect((await expireProTrials({now})).expired).toBe(0);expect(db.user.updateMany.mock.calls[0][0].where).toEqual({id:'race',planTier:'PRO_TRIAL',proTrialEndsAt:end,stripeSubscriptionId:null});});
});
