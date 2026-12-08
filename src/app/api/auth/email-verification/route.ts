import {NextResponse} from 'next/server';
import {allowAuthRequest,requestEmailVerification,confirmEmail} from '@/services/email-verification';
import {createSession,sessionCookieOptions} from '@/lib/auth';

export async function POST(request:Request){
 try{
  const body=await request.json();
  if(typeof body.token==='string'){
   if(!await allowAuthRequest(request,'verify'))return NextResponse.json({error:'Too many attempts. Please try again later.'},{status:429});
   const userId=await confirmEmail(body.token);
   if(!userId)return NextResponse.json({error:'This link is invalid, expired or already used. Request a new email below.'},{status:400});
   const {token}=await createSession(userId);
   const response=NextResponse.json({success:true});
   response.cookies.set('session_token',token,sessionCookieOptions());
   return response;
  }
  const email=typeof body.email==='string'?body.email.trim().toLowerCase():'';
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return NextResponse.json({error:'Enter a valid email address.'},{status:400});
  if(!await allowAuthRequest(request,'verification-email',email))return NextResponse.json({error:'Too many requests. Please try again later.'},{status:429});
  await requestEmailVerification(email);
  return NextResponse.json({success:true,message:'If this account needs confirmation, a verification email has been sent.'});
 }catch{return NextResponse.json({error:'Unable to complete verification. Please try again.'},{status:503});}
}
