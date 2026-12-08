import {describe,it,expect,vi,afterEach} from 'vitest';
import {canManageHostBookings} from '@/lib/scheduling-permissions';
import {createCalendarOAuthState,validateCalendarOAuthState} from '@/lib/google-calendar-oauth-state';
afterEach(()=>{vi.useRealTimers();});
describe('booking workspace authorization',()=>{
 it.each(['OWNER','ADMIN'])('rejects cross-company %s',role=>{expect(canManageHostBookings({id:'actor',role,companyId:'a'},{id:'host',companyId:'b'})).toBe(false);expect(canManageHostBookings({id:'actor',role,companyId:'a'},{id:'host',companyId:'a'})).toBe(true);});
 it('allows own records and platform management but not peer users',()=>{expect(canManageHostBookings({id:'host',role:'USER'},{id:'host'})).toBe(true);expect(canManageHostBookings({id:'actor',role:'SUPERADMIN'},{id:'host',companyId:'b'})).toBe(true);expect(canManageHostBookings({id:'actor',role:'USER',companyId:'a'},{id:'host',companyId:'a'})).toBe(false);expect(canManageHostBookings({id:'actor',role:'ADMIN'},{id:'host'})).toBe(false);});
});
describe('Google Calendar OAuth state',()=>{
 it('uses a random nonce bound to the signed-in account',()=>{const a=createCalendarOAuthState('u');const b=createCalendarOAuthState('u');expect(a.state).not.toBe(b.state);expect(a.state).toHaveLength(64);expect(validateCalendarOAuthState(a.state,a.cookie,'u')).toBe(true);expect(validateCalendarOAuthState(a.state,a.cookie,'other')).toBe(false);});
 it('rejects forged, missing and malformed state',()=>{const a=createCalendarOAuthState('u');expect(validateCalendarOAuthState('u',a.cookie,'u')).toBe(false);expect(validateCalendarOAuthState(a.state,undefined,'u')).toBe(false);expect(validateCalendarOAuthState(a.state,'broken','u')).toBe(false);});
 it('expires state after ten minutes',()=>{vi.useFakeTimers();const a=createCalendarOAuthState('u');vi.advanceTimersByTime(600001);expect(validateCalendarOAuthState(a.state,a.cookie,'u')).toBe(false);});
});
