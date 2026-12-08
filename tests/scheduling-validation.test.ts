import {describe,it,expect} from 'vitest';import {availabilityEntrySchema,bookingRequestSchema,validateBookingWindow} from '@/lib/scheduling-validation';
const config={dayOfWeek:2,startTime:'09:00',endTime:'17:00',duration:30,buffer:10,isActive:true};const now=new Date('2026-11-23T12:00:00Z');
const validate=(start:string,end:string,availability=config)=>validateBookingWindow({start:new Date(start),end:new Date(end),timeZone:'America/Los_Angeles',availability,now});
describe('scheduling input and time safety',()=>{
 it('accepts a future exact host-local slot with buffer',()=>{expect(()=>validate('2026-11-24T17:40:00Z','2026-11-24T18:10:00Z')).not.toThrow();});
 it.each([['2026-11-24T17:30:00Z','2026-11-24T18:00:00Z'],['2026-11-24T17:00:01Z','2026-11-24T17:30:01Z'],['2026-11-24T17:00:00Z','2026-11-24T17:30:30Z'],['2026-11-24T17:00:00Z','2026-12-01T17:30:00Z'],['2026-11-17T17:00:00Z','2026-11-17T17:30:00Z']])('rejects malformed/off-grid/past/multi-day slot %s', (start,end)=>{expect(()=>validate(start,end)).toThrow();});
 it('rejects unsafe availability buffers and reversed hours',()=>{expect(()=>availabilityEntrySchema.parse({...config,buffer:-30})).toThrow();expect(()=>availabilityEntrySchema.parse({...config,startTime:'18:00'})).toThrow();expect(()=>availabilityEntrySchema.parse({...config,startTime:'24:00'})).toThrow();});
 it('rejects non-string customer data and invalid email before side effects',()=>{expect(bookingRequestSchema.safeParse({clientName:[],clientEmail:'bad',startTime:'2026-11-24T17:00:00Z',endTime:'2026-11-24T17:30:00Z'}).success).toBe(false);});
 it('rejects a DST-fold interval whose apparent local duration differs',()=>{expect(()=>validateBookingWindow({start:new Date('2026-11-01T08:40:00Z'),end:new Date('2026-11-01T09:10:00Z'),timeZone:'America/Los_Angeles',availability:{...config,dayOfWeek:0,startTime:'00:00',endTime:'04:00'},now:new Date('2026-10-31T12:00:00Z')})).toThrow();});
});
