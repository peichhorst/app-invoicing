import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it,vi} from 'vitest';
vi.mock('next/navigation',()=>({useRouter:()=>({refresh:vi.fn()})}));
vi.mock('@/app/dashboard/(with-shell)/admin/users/DeleteUserButton',()=>({DeleteUserButton:()=>null}));
vi.mock('@/app/dashboard/(with-shell)/admin/users/ImpersonateUserButton',()=>({ImpersonateUserButton:()=>null}));
vi.mock('@/components/ui/ConfirmationModal',()=>({ConfirmationModal:()=>null}));
import {AdminUsersTable} from '@/app/dashboard/(with-shell)/admin/users/AdminUsersTable';
vi.stubGlobal('React',React);
it('combines controls, subscription source and dates in one Plan column',()=>{
 const html=renderToStaticMarkup(<AdminUsersTable members={[
 {id:'manual',name:'Manual Owner',email:'manual@example.test',role:'OWNER',planTier:'PRO'},
 {id:'paid',name:'Paid Owner',email:'paid@example.test',role:'OWNER',planTier:'PRO',isPlanStripeManaged:true},
 {id:'expired',name:'Expired Owner',email:'expired@example.test',role:'OWNER',planTier:'FREE',planTrialEndsAt:'2020-01-01T00:00:00Z'}
 ]}/>);
 expect(html.match(/<th[^>]*>\s*Plan\s*<\/th>/g)).toHaveLength(1);
 expect(html).not.toContain('Paid Subscription');expect(html).not.toContain('Paid subscription');
 expect(html).toContain('Subscribed');expect(html).toContain('No expiration');expect(html).toContain('Trial expired');expect(html).toContain('Expired ');
 expect(html).toContain('Pro (manual)');
 expect(html).toContain('Account confirmation');
 const headers=[...html.matchAll(/<th(?:\s[^>]*)?>([\s\S]*?)<\/th>/g)].map(match=>match[1].trim());expect(headers.slice(1,3)).toEqual(['Name','Account confirmation']);expect(html).toContain('Unconfirmed');expect(html).not.toContain('Pending');
});

it('shows confirmed owners using the same confirmation status as members',()=>{const html=renderToStaticMarkup(<AdminUsersTable members={[{id:'owner',email:'owner@example.test',role:'OWNER',planTier:'FREE',isConfirmed:true}]}/>);expect(html).toMatch(/<option value="confirmed" selected=""[ >]/);expect(html).not.toMatch(/<option value="unconfirmed" selected/);});

it('does not repeat workspace inheritance labels for team members',()=>{const html=renderToStaticMarkup(<AdminUsersTable members={[{id:'member',email:'member@example.test',role:'USER',planTier:'PRO',planOwnerId:'owner'}]}/>);expect(html).not.toContain('(inherited)');expect(html).not.toContain('Via workspace');expect(html).toContain('Manual');});
