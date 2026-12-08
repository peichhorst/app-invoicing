import { describe, expect, it, vi } from 'vitest';
vi.mock('@/lib/prisma',()=>({default:{}}));
vi.mock('@/lib/google-calendar',()=>({getGoogleCalendarBusyTimes:vi.fn()}));
vi.mock('@/lib/google-calendar-events',()=>({googleBusyExcludingBooking:vi.fn()}));
import { eligibleEventHosts, eventGoogleBusy, type SchedulingEvent, type EventBooking } from '@/services/team-availability';
const start=new Date('2026-12-07T18:00:00Z'),end=new Date('2026-12-07T18:30:00Z');
const host=(id:string)=>({userId:id,user:{id,timezone:'America/Los_Angeles',availabilities:[{dayOfWeek:1,startTime:'09:00',endTime:'17:00',buffer:0,isActive:true}],availabilityExceptions:[]}});
const event={mode:'ROUND_ROBIN',duration:30,buffer:0,hosts:[host('one'),host('two')]} as unknown as SchedulingEvent;
const booking=(userId:string,participants:string[],from:string,to:string)=>({userId,bufferMinutes:0,participants:participants.map(userId=>({userId})),startTime:new Date(from),endTime:new Date(to)}) as EventBooking;
describe('team availability intersection',()=>{
 it('excludes all booked participants even when another host is primary',()=>{
  const reserved=booking('outside',['two'],'2026-12-07T18:15:00Z','2026-12-07T18:45:00Z');
  expect(eligibleEventHosts(event,start,end,[reserved],{}).map(h=>h.userId)).toEqual(['one']);
 });
 it('requires a customer choice for member-selection pages',()=>{
  const member={...event,mode:'MEMBER'};
  expect(eligibleEventHosts(member,start,end,[],{})).toEqual([]);
  expect(eligibleEventHosts(member,start,end,[],{},'two').map(h=>h.userId)).toEqual(['two']);
  expect(eligibleEventHosts(member,start,end,[],{},'outside')).toEqual([]);
 });
 it('applies buffers to external busy time and neighboring app reservations',()=>{
  const buffered={...event,buffer:15};
  const next=booking('one',[],'2026-12-07T18:40:00Z','2026-12-07T19:00:00Z');
  const busy={two:[{start:new Date('2026-12-07T17:50:00Z'),end:new Date('2026-12-07T17:55:00Z')}]};
  expect(eligibleEventHosts(buffered,start,end,[next],busy)).toEqual([]);
  expect(eligibleEventHosts(event,start,end,[next],busy)).toHaveLength(2);
 });
 it('requires every collective host to be working and available',()=>{
  const collective={...event,mode:'COLLECTIVE'};
  expect(eligibleEventHosts(collective,start,end,[],{})).toHaveLength(2);
  const unavailable={...collective,hosts:[host('one'),{...host('two'),user:{...host('two').user,availabilityExceptions:[{date:'2026-12-07',closed:true,windows:[]}]}}]} as unknown as SchedulingEvent;
  expect(eligibleEventHosts(unavailable,start,end,[],{})).toHaveLength(1);
 });
});

import {getGoogleCalendarBusyTimes} from '@/lib/google-calendar';
describe('required host calendar isolation',()=>{
 it('checks only the selected member’s calendar',async()=>{vi.mocked(getGoogleCalendarBusyTimes).mockResolvedValue([]);const member={...event,mode:'MEMBER',hosts:event.hosts.map(h=>({...h,user:{...h.user,googleCalendarConnected:true}}))};await eventGoogleBusy(member,start,end,undefined,'two');expect(getGoogleCalendarBusyTimes).toHaveBeenCalledWith('two',start,end,{strict:true});expect(getGoogleCalendarBusyTimes).toHaveBeenCalledTimes(1);vi.clearAllMocks();});
 it('excludes a failed round-robin host without assuming that host is free',async()=>{vi.mocked(getGoogleCalendarBusyTimes).mockImplementation(async id=>{if(id==='one')throw new Error('Provider unavailable');return [];});const team={...event,hosts:event.hosts.map(h=>({...h,user:{...h.user,googleCalendarConnected:true}}))};const busy=await eventGoogleBusy(team,start,end);expect(eligibleEventHosts(team,start,end,[],busy).map(h=>h.userId)).toEqual(['two']);await expect(eventGoogleBusy({...team,mode:'COLLECTIVE'},start,end)).rejects.toThrow('could not be verified');vi.clearAllMocks();});
});
