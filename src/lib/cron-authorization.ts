import { createHmac, createHash, timingSafeEqual } from 'node:crypto';

/** Fail closed unless the scheduler presents the configured credential. */
export function isAuthorizedCron(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 32) return false;
  const actual = Buffer.from(request.headers.get('authorization') ?? '');
  const expected = Buffer.from(`Bearer ${secret}`);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** Supabase's extension-owned HTTP queue receives a short-lived MAC, never the bearer credential. */
export function schedulingCronSignature(request:Request,now=Date.now()):string|null{
 const secret=process.env.CRON_SECRET;if(!secret||secret.length<32)return null;
 const timestamp=request.headers.get('x-clientwave-cron-time')??'',signature=request.headers.get('x-clientwave-cron-signature')??'';
 if(!/^\d{10}$/.test(timestamp)||!/^([a-f0-9]{64})$/.test(signature))return null;
 const age=now/1000-Number(timestamp);if(age < -30 || age > 90)return null;
 if(request.method!=='GET'||new URL(request.url).pathname!=='/api/cron/scheduling')return null;
 const expected=createHmac('sha256',secret).update('clientwave-scheduling-v1:'+timestamp).digest('hex');
 if(!timingSafeEqual(Buffer.from(expected),Buffer.from(signature)))return null;
 return createHash('sha256').update(signature).digest('hex');
}
