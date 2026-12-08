import {beforeAll,afterAll,describe,it,expect,vi} from 'vitest';
import {config} from 'dotenv';import {randomUUID} from 'node:crypto';
const mail=vi.hoisted(()=>({send:vi.fn(),notify:vi.fn()}));
vi.mock('@/lib/email',()=>({sendVerificationEmail:mail.send,notifySuperadminsOfConfirmation:mail.notify}));
describe.runIf(process.env.RUN_CONFIRMATION_DB_TESTS==='1')('local email verification persistence',()=>{
 let prisma:typeof import('@/lib/prisma')['default'];let service:typeof import('@/services/email-verification');let id:string;const email='confirmation-qa-'+randomUUID()+'@example.invalid';
 beforeAll(async()=>{config({path:'.env.local',quiet:true});const db=new URL(process.env.DATABASE_URL??'');if(!['localhost','127.0.0.1'].includes(db.hostname)||db.port!=='5433')throw new Error('QA restricted to localhost:5433');prisma=(await import('@/lib/prisma')).default;service=await import('@/services/email-verification');},30000);
 afterAll(async()=>{await prisma?.magicLink.deleteMany({where:{email}});if(id)await prisma.user.deleteMany({where:{id}});await prisma?.$disconnect();},30000);
 it('confirms once under concurrent submissions, revokes old sessions and preserves account/plan',async()=>{
 const user=await prisma.user.create({data:{email,name:'Local confirmation QA',password:'not-a-login',role:'OWNER',planTier:'PRO',stripeSubscriptionId:'ADMIN_GRANTED:'+email,isConfirmed:false}});id=user.id;
 await prisma.session.create({data:{userId:id,token:randomUUID(),expiresAt:new Date('2099-01-01')}});
 await service.requestEmailVerification(email);const token=mail.send.mock.calls[0][1];
 const results=await Promise.all([service.confirmEmail(token),service.confirmEmail(token)]);expect(results.filter(Boolean)).toEqual([id]);expect(mail.notify).toHaveBeenCalledOnce();
 const confirmed=await prisma.user.findUniqueOrThrow({where:{id}});expect(confirmed).toMatchObject({isConfirmed:true,role:'OWNER',planTier:'PRO'});expect(await prisma.session.count({where:{userId:id}})).toBe(0);expect(await service.confirmEmail(token)).toBeNull();
 },30000);
});
