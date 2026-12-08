import { describe, expect, it } from 'vitest';
import { isAuthorizedGoogleWatch } from '@/lib/google-watch-authorization';
const now=new Date('2026-11-24T12:00:00Z');
const watch={googleWatchChannelId:'channel',googleWatchResourceId:'resource',googleWatchToken:'random-secret',googleWatchExpiration:new Date(now.getTime()+60000)};
const headers=()=>new Headers({'x-goog-channel-id':'channel','x-goog-resource-id':'resource','x-goog-channel-token':'random-secret'});
describe('Google push authentication',()=>{
 it('accepts only the active channel, resource and token together',()=>{
  expect(isAuthorizedGoogleWatch(headers(),watch,now)).toBe(true);
  for(const name of ['x-goog-channel-id','x-goog-resource-id','x-goog-channel-token']){const forged=headers();forged.set(name,'forged');expect(isAuthorizedGoogleWatch(forged,watch,now)).toBe(false);}
 });
 it('rejects missing tokens, legacy unsigned watches and expired watches',()=>{
  const missing=headers();missing.delete('x-goog-channel-token');
  expect(isAuthorizedGoogleWatch(missing,watch,now)).toBe(false);
  expect(isAuthorizedGoogleWatch(headers(),{...watch,googleWatchToken:null},now)).toBe(false);
  expect(isAuthorizedGoogleWatch(headers(),{...watch,googleWatchExpiration:now},now)).toBe(false);
 });
});
