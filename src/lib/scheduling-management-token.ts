import { createHash,createHmac,timingSafeEqual } from 'node:crypto';
const secret=()=>{const value=process.env.SCHEDULING_TOKEN_SECRET;if(!value||value.length<32)throw new Error('Scheduling management token secret is not configured.');return value;};
/** Derive a stable customer-management token without storing the bearer token in the database. */
export function schedulingManagementToken(booking:{id:string;createdAt:Date}) {
  const signature=createHmac('sha256',secret()).update(`${booking.id}:${booking.createdAt.toISOString()}`).digest('base64url');
  return `${booking.id}.${signature}`;
}
/** Store and compare a digest so changing the saved digest revokes a management link. */
export function schedulingTokenDigest(token:string){return createHash('sha256').update(token).digest('hex');}
/** Verify a management token against both server signing material and the booking's stored digest. */
export function validSchedulingToken(token:string,booking:{id:string;createdAt:Date;manageTokenHash:string|null;manageTokenExpiresAt:Date|null},now=new Date()) {
  if(!booking.manageTokenHash||!booking.manageTokenExpiresAt||booking.manageTokenExpiresAt<=now)return false;
  const expected=Buffer.from(schedulingManagementToken(booking));const received=Buffer.from(token);const digest=Buffer.from(schedulingTokenDigest(token));const stored=Buffer.from(booking.manageTokenHash);
  return expected.length===received.length&&digest.length===stored.length&&timingSafeEqual(expected,received)&&timingSafeEqual(digest,stored);
}
