import { afterEach, describe, expect, it, vi } from 'vitest';
import {createHmac} from 'node:crypto';
import { isAuthorizedCron, schedulingCronSignature } from '@/lib/cron-authorization';
afterEach(() => { vi.unstubAllEnvs(); });
describe('scheduler authorization', () => {
  const secret = 'a'.repeat(32);
  const request = (authorization?: string) => new Request('https://example.test/api/cron/scheduling', { headers: authorization ? { authorization } : {} });
  it('fails closed without a configured strong credential', () => {
    vi.stubEnv('CRON_SECRET', '');
    expect(isAuthorizedCron(request())).toBe(false);
    vi.stubEnv('CRON_SECRET', 'short');
    expect(isAuthorizedCron(request('Bearer short'))).toBe(false);
  });
  it('requires the exact scheduler bearer credential', () => {
    vi.stubEnv('CRON_SECRET', secret);
    expect(isAuthorizedCron(request())).toBe(false);
    expect(isAuthorizedCron(request(`Bearer ${'b'.repeat(32)}`))).toBe(false);
    expect(isAuthorizedCron(request(`Basic ${secret}`))).toBe(false);
    expect(isAuthorizedCron(request(`Bearer ${secret}`))).toBe(true);
  });
});

describe('short-lived scheduler MAC',()=>{
 const secret='s'.repeat(32),now=1795550400000;
 function signed(timestamp=Math.floor(now/1000).toString(),path='/api/cron/scheduling',key=secret){return new Request('https://example.test'+path,{headers:{'x-clientwave-cron-time':timestamp,'x-clientwave-cron-signature':createHmac('sha256',key).update('clientwave-scheduling-v1:'+timestamp).digest('hex')}});}
 it('accepts the exact endpoint and returns a stable nonce digest for replay protection',()=>{vi.stubEnv('CRON_SECRET',secret);const a=schedulingCronSignature(signed(),now);expect(a).toMatch(/^[a-f0-9]{64}$/);expect(schedulingCronSignature(signed(),now)).toBe(a);expect(schedulingCronSignature(signed(undefined,'/api/cron/recurring-invoices'),now)).toBeNull();expect(schedulingCronSignature(signed(undefined,undefined,'wrong'),now)).toBeNull();});
 it('rejects stale and excessively future-dated signatures',()=>{vi.stubEnv('CRON_SECRET',secret);expect(schedulingCronSignature(signed(String(now/1000-91)),now)).toBeNull();expect(schedulingCronSignature(signed(String(now/1000+31)),now)).toBeNull();});
});
