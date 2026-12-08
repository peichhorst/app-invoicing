import { markAccountConfirmed } from '@/services/account-confirmation';
import { notifySuperadminsOfConfirmation } from '@/lib/email';
import crypto from 'node:crypto';
import type {Prisma} from '@prisma/client';
import prisma from '@/lib/prisma';
import {sendVerificationEmail} from '@/lib/email';

const TOKEN_PREFIX='email-verify:';
const TOKEN_LIFETIME=24*60*60*1000;
const digest=(value:string)=>crypto.createHash('sha256').update(value).digest('hex');

/** Durable fixed-window limits shared by registration, login and verification requests. */
export async function allowAuthRequest(request:Request, action:string, email?:string) {
 const ip=request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
 const window=Math.floor(Date.now()/(15*60*1000));
 const keys=[{id:`auth:${action}:ip:${digest(ip)}:${window}`,max:30}];
 if(email)keys.push({id:`auth:${action}:email:${digest(email.toLowerCase())}:${window}`,max:5});
 for(const key of keys){
  const bucket=await prisma.rateLimitBucket.upsert({where:{id:key.id},create:{id:key.id,count:1,expiresAt:new Date((window+1)*15*60*1000)},update:{count:{increment:1}}});
  if(bucket.count>key.max)return false;
 }
 return true;
}

/** Send a purpose-bound verification link; only a hash of its secret is stored. */
export async function requestEmailVerification(email:string, requireFreshProof=false) {
 const user=await prisma.user.findFirst({where:{email:{equals:email,mode:'insensitive'}},select:{id:true,email:true,isConfirmed:true}});
 if(!user || (user.isConfirmed && !requireFreshProof))return;
 const secret=crypto.randomBytes(32).toString('hex');
 const token=`${user.id}.${secret}`;
 await prisma.magicLink.create({data:{token:TOKEN_PREFIX+digest(token),email:user.email,expiresAt:new Date(Date.now()+TOKEN_LIFETIME)}});
 await sendVerificationEmail(user.email,token);
}

/** Atomically consume one email proof and confirm only its original account/email. */
export async function confirmEmail(token:string) {
 if(!/^[a-zA-Z0-9_-]+\.[a-f0-9]{64}$/.test(token))return null;
 const userId=token.split('.')[0];
 const result = await prisma.$transaction(async(tx:Prisma.TransactionClient)=>{
  const storedToken=TOKEN_PREFIX+digest(token);
  const link=await tx.magicLink.findUnique({where:{token:storedToken}});
  if(!link || link.used || link.expiresAt<=new Date())return null;
  const user=await tx.user.findFirst({where:{id:userId,email:link.email},select:{id:true}});
  if(!user)return null;
  const claimed=await tx.magicLink.updateMany({where:{id:link.id,used:false,expiresAt:{gt:new Date()}},data:{used:true}});
  if(claimed.count!==1)return null;
  const newlyConfirmed = await markAccountConfirmed(tx, userId, link.email);
  const updated=await tx.user.updateMany({where:{id:userId,email:link.email},data:{isConfirmed:true,inviteToken:null,inviteTokenExpires:null}});
  if(updated.count!==1)throw new Error('Email changed during verification');
  await tx.session.deleteMany({where:{userId}});
  return { id: user.id, email: link.email, newlyConfirmed };
 });
 if (result?.newlyConfirmed) await notifySuperadminsOfConfirmation(result.email);
 return result?.id ?? null;
}
