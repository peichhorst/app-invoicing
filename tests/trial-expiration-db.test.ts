import {beforeAll,afterAll,describe,it,expect} from 'vitest';
import {config} from 'dotenv';import {randomUUID} from 'node:crypto';
describe.runIf(process.env.RUN_TRIAL_DB_TESTS==='1')('local trial expiry persistence',()=>{
 let prisma:typeof import('@/lib/prisma')['default'];let expire:typeof import('@/services/trial-expiration')['expireProTrials'];const ids:string[]=[];let companyId:string;const prefix='trial-qa-'+randomUUID();
 beforeAll(async()=>{config({path:'.env.local',quiet:true});const db=new URL(process.env.DATABASE_URL??'');if(!['localhost','127.0.0.1'].includes(db.hostname)||db.port!=='5433')throw new Error('Trial QA is restricted to localhost:5433.');prisma=(await import('@/lib/prisma')).default;expire=(await import('@/services/trial-expiration')).expireProTrials;},30000);
 afterAll(async()=>{if(companyId){await prisma.client.deleteMany({where:{companyId}});await prisma.company.delete({where:{id:companyId}});}if(ids.length)await prisma.user.deleteMany({where:{id:{in:ids}}});await prisma?.$disconnect();},30000);
 it('expires only stale unpaid trials, preserves history/roles and never archives customer records',async()=>{
  for(const [suffix,planTier,end,subscription] of [['expired','PRO_TRIAL',new Date('2020-02-01Z'),null],['legacy','PRO_TRIAL\r\n',null,null],['active','PRO_TRIAL',new Date('2099-01-01Z'),null],['paid','PRO',null,'ADMIN_GRANTED:qa'],['linked','PRO_TRIAL',new Date('2020-02-01Z'),'sub_fake']] as const){const user=await prisma.user.create({data:{name:'Local Trial QA',email:prefix+'-'+suffix+'@example.invalid',password:'not-a-login',role:'OWNER',planTier,proTrialEndsAt:end,createdAt:new Date('2020-01-01Z'),stripeSubscriptionId:subscription}});ids.push(user.id);}
  const company=await prisma.company.create({data:{name:prefix,ownerId:ids[0]}});companyId=company.id;await prisma.user.update({where:{id:ids[0]},data:{companyId}});
  for(let i=0;i<5;i++)await prisma.client.create({data:{companyId,contactName:'Preserved customer '+i,email:prefix+'-'+i+'@example.invalid',archived:false}});
  const results:Array<{scanned:number;expired:number}>=[];for(const id of ids)results.push(await expire({userId:id}));expect(results.map(r=>r.expired)).toEqual([1,1,0,0,0]);
  const expired=await prisma.user.findUniqueOrThrow({where:{id:ids[0]}});expect(expired.planTier).toBe('FREE');expect(expired.role).toBe('OWNER');expect(expired.proTrialEndsAt?.toISOString()).toBe('2020-02-01T00:00:00.000Z');expect(await prisma.client.count({where:{companyId,archived:false}})).toBe(5);
  expect((await expire({userId:ids[0]})).expired).toBe(0);expect((await prisma.user.findUniqueOrThrow({where:{id:ids[3]}})).stripeSubscriptionId).toBe('ADMIN_GRANTED:qa');
 },30000);
});
