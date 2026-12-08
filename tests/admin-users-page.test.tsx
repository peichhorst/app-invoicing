import React from 'react';import {describe,it,expect,vi,beforeEach} from 'vitest';
const state=vi.hoisted(()=>({role:'SUPERADMIN',findMany:vi.fn(),table:vi.fn(),rates:vi.fn()}));
vi.mock('@/services/sitewide-subscription-rate',()=>({getDirectSubscriptionRates:state.rates}));
vi.mock('@/lib/auth',()=>({getCurrentUser:async()=>({id:'viewer',role:state.role})}));vi.mock('@lib/prisma',()=>({default:{user:{findMany:state.findMany}}}));
vi.mock('next/navigation',()=>({redirect:(path:string)=>{throw new Error('redirect:'+path);}}));
vi.mock('@/app/dashboard/(with-shell)/admin/users/AdminUsersTable',()=>({AdminUsersTable:state.table}));
import Page from '@/app/dashboard/(with-shell)/admin/users/page';
vi.stubGlobal('React',React);
beforeEach(()=>{vi.clearAllMocks();state.role='SUPERADMIN';state.rates.mockResolvedValue(new Map());state.findMany.mockResolvedValue([]);});
describe('sitewide user subscription mapping',()=>{
 it('uses the workspace owner billing even when a teammate has a stale personal Stripe link',async()=>{state.findMany.mockResolvedValue([{id:'member',email:'member@example.test',role:'USER',planTier:'PRO',stripeSubscriptionId:'sub_stale',company:{name:'Manual Co',owner:{id:'owner',planTier:'PRO',stripeSubscriptionId:'ADMIN_GRANTED:owner',subscriptionCancelAt:null}}}]);const page=await Page();const children=(page.props.children.props.children);const table=children[1].props.children;expect(table.props.members[0]).toMatchObject({planTier:'PRO',planOwnerId:'owner',isPlanStripeManaged:false,planSubscriptionCancelAt:null});});
 it('passes the owner subscription cancellation date to inherited users',async()=>{state.findMany.mockResolvedValue([{id:'member',email:'member@example.test',role:'ADMIN',company:{name:'Paid Co',owner:{id:'owner',planTier:'PRO',stripeSubscriptionId:'sub_real',subscriptionCancelAt:new Date('2026-12-01T12:00:00Z')}}}]);const page=await Page();const table=page.props.children.props.children[1].props.children;expect(table.props.members[0]).toMatchObject({isPlanStripeManaged:true,planOwnerId:'owner',planSubscriptionCancelAt:'2026-12-01T12:00:00.000Z'});});
 it('shows Free access for an expired workspace trial and includes its original deadline',async()=>{state.findMany.mockResolvedValue([{id:'member',email:'member@example.test',role:'USER',company:{name:'Expired',owner:{id:'owner',planTier:'PRO_TRIAL',proTrialEndsAt:new Date('2020-01-01T00:00:00Z'),createdAt:new Date('2019-12-02T00:00:00Z'),stripeSubscriptionId:null}}}]);const page=await Page();expect(page.props.children.props.children[1].props.children.props.members[0]).toMatchObject({planTier:'FREE',planOwnerId:'owner',planTrialEndsAt:'2020-01-01T00:00:00.000Z'});});
 it.each([['OWNER','/dashboard/team'],['USER','/dashboard'],['ADMIN','/dashboard']])('blocks %s from sitewide management',async(role,path)=>{state.role=role;await expect(Page()).rejects.toThrow('redirect:'+path);expect(state.findMany).not.toHaveBeenCalled();});
});

it('looks up the direct account subscription and keeps its price off inherited seats',async()=>{
 const owner={id:'owner',role:'OWNER',email:'owner@example.invalid',planTier:'PRO',stripeSubscriptionId:'sub_agreed'};
 state.findMany.mockResolvedValue([owner,{id:'seat',role:'USER',email:'seat@example.invalid',company:{owner}}]);
 state.rates.mockResolvedValue(new Map([['sub_agreed','$17.00/month']]));
 const page=await Page();
 const members=page.props.children.props.children[1].props.children.props.members;
 expect(state.rates).toHaveBeenCalledWith(['sub_agreed']);
 expect(members.find((m:{id:string})=>m.id==='owner').subscriptionRate).toBe('$17.00/month');
 expect(members.find((m:{id:string})=>m.id==='seat').subscriptionRate).toBeUndefined();
});
