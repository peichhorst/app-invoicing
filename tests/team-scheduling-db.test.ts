import {beforeAll,afterAll,describe,it,expect,vi} from 'vitest';
import {config} from 'dotenv';
import {randomUUID} from 'node:crypto';

const enabled=process.env.RUN_SCHEDULING_DB_TESTS==='1';
describe.runIf(enabled)('isolated local scheduling database lifecycle',()=>{
 let prisma:typeof import('@/lib/prisma')['default'];
 let reserve:typeof import('@/services/team-booking')['reserveTeamAppointment'];
 let change:typeof import('@/services/appointment-management')['changeAppointment'];
 let confirm:typeof import('@/services/appointment-payments')['confirmPaidAppointment'];
 let include:typeof import('@/services/team-booking')['bookingInclude'];
 let companyId:string,ownerId:string,secondId:string;const prefix='scheduling-qa-'+randomUUID();
 const at=(days:number,hour=12)=>{const d=new Date();d.setUTCDate(d.getUTCDate()+days);d.setUTCHours(hour,0,0,0);return d;};
 beforeAll(async()=>{
  config({path:'.env.local',quiet:true});const url=new URL(process.env.DATABASE_URL??'');if(!['localhost','127.0.0.1'].includes(url.hostname)||url.port!=='5433')throw new Error('Scheduling DB verification is restricted to the local development database on port 5433.');
  vi.stubEnv('ENABLE_DEV_EMAIL','false');vi.stubEnv('NODE_ENV','test');vi.stubGlobal('fetch',vi.fn(()=>{throw new Error('External network is forbidden in local scheduling QA.');}));
  process.env.SCHEDULING_TOKEN_SECRET='local-scheduling-test-secret-32-characters';
  console.log('QA setup: importing database');
  prisma=(await import('@/lib/prisma')).default;
  console.log('QA setup: importing booking services');
  ({reserveTeamAppointment:reserve,bookingInclude:include}=await import('@/services/team-booking'));
  ({changeAppointment:change}=await import('@/services/appointment-management'));
  ({confirmPaidAppointment:confirm}=await import('@/services/appointment-payments'));
  console.log('QA setup: creating isolated workspace');
  const owner=await prisma.user.create({data:{name:'Scheduling QA Owner',email:prefix+'@example.invalid',password:'not-a-login',timezone:'UTC'}});ownerId=owner.id;
  const company=await prisma.company.create({data:{name:prefix,ownerId:owner.id,stripeAccountId:'acct_mock',stripePublishableKey:'pk_test_mock'}});companyId=company.id;
  await prisma.user.update({where:{id:ownerId},data:{companyId,role:'OWNER'}});
  const second=await prisma.user.create({data:{name:'Scheduling QA Member',email:prefix+'-member@example.invalid',password:'not-a-login',timezone:'UTC',companyId}});secondId=second.id;
  for(const userId of [ownerId,secondId])for(let dayOfWeek=0;dayOfWeek<7;dayOfWeek++)await prisma.availability.create({data:{userId,dayOfWeek,startTime:'09:00',endTime:'17:00',duration:30,buffer:0,isActive:true}});
  console.log('QA setup: workspace ready');
 },60000);
 afterAll(async()=>{if(!prisma)return;if(companyId){await prisma.booking.deleteMany({where:{userId:{in:[ownerId,secondId]}}});await prisma.invoice.deleteMany({where:{userId:{in:[ownerId,secondId]}}});await prisma.lead.deleteMany({where:{companyId}});await prisma.client.deleteMany({where:{companyId}});await prisma.schedulingEventType.deleteMany({where:{companyId}});await prisma.company.delete({where:{id:companyId}});}if(ownerId)await prisma.user.deleteMany({where:{id:{in:[ownerId,secondId].filter(Boolean)}}});await prisma.$disconnect();vi.unstubAllGlobals();vi.unstubAllEnvs();},30000);
 const event=async(mode:string,priceCents=0,hosts=[ownerId,secondId])=>prisma.schedulingEventType.create({data:{companyId,ownerId,slug:prefix+'-'+randomUUID(),name:'QA appointment',mode,timezone:'UTC',duration:30,buffer:10,noticeMinutes:0,horizonDays:30,priceCents,hosts:{create:hosts.map(userId=>({userId}))}}});
 const input=(e:{updatedAt:Date},start:Date,key=randomUUID())=>({requestKey:key,eventVersion:e.updatedAt.toISOString(),clientName:'QA Customer',clientEmail:prefix+'-'+key+'@example.invalid',startTime:start.toISOString(),answers:{}});
 it('assigns concurrent round-robin requests to distinct hosts and makes retries idempotent',async()=>{
  const e=await event('ROUND_ROBIN'),first=input(e,at(7)),second=input(e,at(7));
  const results=await Promise.all([reserve(e.slug,first),reserve(e.slug,second)]);
  const rows=await prisma.booking.findMany({where:{eventTypeId:e.id}});expect(rows).toHaveLength(2);expect(new Set(rows.map(r=>r.userId)).size).toBe(2);
  await expect(reserve(e.slug,input(e,at(7)))).rejects.toThrow('no longer available');
  expect((await reserve(e.slug,first)).bookingId).toBe(results[0].bookingId);
  await expect(reserve(e.slug,{...first,clientEmail:'different@example.invalid'})).rejects.toThrow('already been used');
 },30000);

 it('claims durable delivery work once across concurrent workers without sending real email',async()=>{
  const booking=await prisma.booking.findFirstOrThrow({where:{userId:{in:[ownerId,secondId]},status:'CONFIRMED'}});
  const {processSchedulingJobs}=await import('@/services/scheduling-jobs');
  const results=await Promise.all([processSchedulingJobs(booking.id),processSchedulingJobs(booking.id)]);
  expect(results.reduce((sum,r)=>sum+r.claimed,0)).toBe(3);
  expect(await prisma.bookingNotification.count({where:{bookingId:booking.id,status:'SUPPRESSED'}})).toBe(2);
  expect(await prisma.bookingNotification.count({where:{bookingId:booking.id,kind:'CALENDAR_SYNC',status:'SENT'}})).toBe(1);
 },30000);
 it('retries an older reminder using its first delivery attempt rather than its creation date',async()=>{
  const booking=await prisma.booking.findFirstOrThrow({where:{userId:{in:[ownerId,secondId]},notifications:{some:{status:'SUPPRESSED'}}}});
  const job=await prisma.bookingNotification.create({data:{bookingId:booking.id,key:booking.id+':old-reminder',kind:'REMINDER',dueAt:new Date(),createdAt:new Date(Date.now()-30*86400000),attempts:1,firstAttemptAt:new Date(Date.now()-60000),payload:{startTime:booking.startTime.toISOString(),timezone:'UTC'}}});
  const {processSchedulingJobs}=await import('@/services/scheduling-jobs');const result=await processSchedulingJobs(booking.id);expect(result.failed).toBe(0);expect((await prisma.bookingNotification.findUniqueOrThrow({where:{id:job.id}})).status).toBe('SUPPRESSED');
 },30000);
 it('reserves every collective host, respects date exceptions and releases all hosts on cancellation',async()=>{
  const e=await event('COLLECTIVE'),data=input(e,at(8)),saved=await reserve(e.slug,data);
  const booking=await prisma.booking.findUniqueOrThrow({where:{id:saved.bookingId},include});expect(booking.participants).toHaveLength(2);
  const solo=await event('INDIVIDUAL',0,[secondId]);await expect(reserve(solo.slug,input(solo,at(8)))).rejects.toThrow('no longer available');
  await prisma.availabilityException.create({data:{userId:secondId,date:at(9).toISOString().slice(0,10),closed:true,windows:[]}});
  await expect(change(booking,{action:'RESCHEDULE',startTime:at(9).toISOString(),version:booking.updatedAt.toISOString()})).rejects.toThrow('no longer available');
  const changed=await change(booking,{action:'RESCHEDULE',startTime:at(8,13).toISOString(),version:booking.updatedAt.toISOString()});expect(new Date(changed.startTime).getUTCHours()).toBe(13);
  const current=await prisma.booking.findUniqueOrThrow({where:{id:booking.id},include});await change(current,{action:'CANCEL',version:current.updatedAt.toISOString()});expect(await prisma.bookingNotification.count({where:{bookingId:booking.id,kind:'REMINDER',status:'PENDING'}})).toBe(0);
  await expect(reserve(solo.slug,input(solo,at(8,13)))).resolves.toHaveProperty('status','CONFIRMED');
 },30000);
 it('creates one paid invoice per hold and confirms only verified on-time payments',async()=>{
  const e=await event('INDIVIDUAL',2500,[ownerId]),data=input(e,at(10)),saved=await reserve(e.slug,data);expect(saved.status).toBe('PAYMENT_PENDING');
  const initial=await prisma.booking.findUniqueOrThrow({where:{id:saved.bookingId},include});expect(initial.invoiceId).toBeTruthy();expect(initial.priceCents).toBe(2500);
  expect((await reserve(e.slug,data)).bookingId).toBe(saved.bookingId);expect(await prisma.invoice.count({where:{invoiceNumber:'APPT-'+saved.bookingId}})).toBe(1);
  await confirm(saved.bookingId);expect((await prisma.booking.findUniqueOrThrow({where:{id:saved.bookingId}})).status).toBe('PAYMENT_PENDING');
  await prisma.invoice.update({where:{id:initial.invoiceId!},data:{status:'PAID',amountPaid:25,paidAt:new Date()}});await confirm(saved.bookingId);await confirm(saved.bookingId);
  const confirmed=await prisma.booking.findUniqueOrThrow({where:{id:saved.bookingId},include});expect(confirmed.status).toBe('CONFIRMED');
  expect(await prisma.bookingNotification.count({where:{bookingId:saved.bookingId,kind:'CONFIRMATION_CLIENT'}})).toBe(1);
  await change(confirmed,{action:'CANCEL',version:confirmed.updatedAt.toISOString()});expect((await prisma.invoice.findUniqueOrThrow({where:{id:initial.invoiceId!}})).status).toBe('PAID');
 },30000);
 it('flags late paid holds for staff review and voids cancelled unpaid holds',async()=>{
  const e=await event('INDIVIDUAL',2500,[ownerId]),saved=await reserve(e.slug,input(e,at(11)));const held=await prisma.booking.findUniqueOrThrow({where:{id:saved.bookingId},include});
  await prisma.booking.update({where:{id:held.id},data:{paymentExpiresAt:new Date(Date.now()-60000)}});await prisma.invoice.update({where:{id:held.invoiceId!},data:{status:'PAID',paidAt:new Date(),amountPaid:25}});await confirm(held.id);
  expect((await prisma.booking.findUniqueOrThrow({where:{id:held.id}})).status).toBe('PAYMENT_REVIEW');
  const replacement=await reserve(e.slug,input(e,at(11)));const fresh=await prisma.booking.findUniqueOrThrow({where:{id:replacement.bookingId},include});await change(fresh,{action:'CANCEL',version:fresh.updatedAt.toISOString()});expect((await prisma.invoice.findUniqueOrThrow({where:{id:fresh.invoiceId!}})).status).toBe('VOID');
 },30000);
 it('exports existing upcoming meetings when a host connects a calendar, without retrospective confirmations',async()=>{
  const {saveGoogleTokens}=await import('@/lib/google-calendar');
  const before=await prisma.bookingNotification.count({where:{booking:{userId:{in:[ownerId,secondId]}},kind:{startsWith:'CONFIRMATION'}}});
  await saveGoogleTokens(ownerId,'fake-local-access','fake-local-refresh',3600,'qa-calendar@example.invalid');
  const jobs=await prisma.bookingNotification.findMany({where:{booking:{userId:{in:[ownerId,secondId]}},key:{contains:':CALENDAR_CONNECTED:'}}});expect(jobs.length).toBeGreaterThan(0);expect(jobs.every(job=>job.kind==='CALENDAR_SYNC')).toBe(true);
  expect(await prisma.bookingNotification.count({where:{booking:{userId:{in:[ownerId,secondId]}},kind:{startsWith:'CONFIRMATION'}}})).toBe(before);
  await prisma.user.update({where:{id:ownerId},data:{googleCalendarConnected:false,googleAccessToken:null,googleRefreshToken:null,googleCalendarEmail:null}});
 },30000);

});
