import { describe,it,expect } from 'vitest';
import { describeAdminUserSubscription } from '@/lib/admin-user-subscription';
const owner={id:'owner',planOwnerId:'owner',planTier:'PRO',isPlanStripeManaged:true};
describe('sitewide user billing labels',()=>{
 it('distinguishes Stripe-backed Pro from manual grants',()=>{expect(describeAdminUserSubscription(owner)).toMatchObject({label:'Subscribed',tone:'paid',inherited:false});expect(describeAdminUserSubscription({...owner,isPlanStripeManaged:false})).toMatchObject({label:'Manual',tone:'neutral'});});
 it('does not count trials or merely linked Stripe subscriptions as paid Pro',()=>{expect(describeAdminUserSubscription({...owner,planTier:'PRO_TRIAL'}).label).toBe('Trial');expect(describeAdminUserSubscription({...owner,planTier:'FREE'}).label).toBe('Stripe linked');expect(describeAdminUserSubscription({id:'free',planTier:'FREE'}).label).toBe('No paid subscription');});
 it('labels inherited workspace billing without another individual subscription',()=>{expect(describeAdminUserSubscription({...owner,id:'teammate'})).toMatchObject({label:'Subscribed',inherited:true});});
 it('distinguishes a scheduled cancellation from an ended subscription',()=>{const now=new Date('2026-11-24T12:00:00Z');expect(describeAdminUserSubscription({...owner,planSubscriptionCancelAt:'2026-12-01T12:00:00Z'},now)).toMatchObject({label:'Subscribed',tone:'paid',cancelAt:'2026-12-01T12:00:00.000Z'});expect(describeAdminUserSubscription({...owner,planSubscriptionCancelAt:'2026-11-01T12:00:00Z'},now)).toMatchObject({label:'Ended',tone:'neutral'});});
 it('ignores invalid cancellation dates',()=>{expect(describeAdminUserSubscription({...owner,planSubscriptionCancelAt:'bad'}).cancelAt).toBeNull();});
});

it('distinguishes expired trials from active/grace periods using owner deadlines',()=>{const now=new Date('2026-11-25T12:00:00Z');expect(describeAdminUserSubscription({id:'one',planTier:'FREE',planTrialEndsAt:'2026-01-01T00:00:00Z'},now)).toMatchObject({label:'Trial expired',tone:'neutral'});expect(describeAdminUserSubscription({id:'two',planTier:'PRO_TRIAL',planTrialEndsAt:'2026-11-24T12:00:00Z'},now)).toMatchObject({label:'Trial grace',tone:'trial',trialDateLabel:'Grace until'});});

 it('manual Pro ignores old trial deadlines and has no scheduled expiry',()=>{expect(describeAdminUserSubscription({id:'manual',planTier:'PRO',planTrialEndsAt:'2020-01-01T00:00:00Z',isPlanStripeManaged:false},new Date('2030-01-01'))).toMatchObject({label:'Manual',trialDate:null,cancelAt:null});});
