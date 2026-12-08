import { describe, expect, it } from 'vitest';
import { eventTypeSchema, exceptionSchema, hostWorkingWindowContains, schedulingDayBounds, validateIntakeAnswers } from '@/lib/team-scheduling';

const event = { name: 'Consultation', mode: 'INDIVIDUAL', timezone: 'America/Los_Angeles', duration: 30, hostIds: ['one'] };
const host = { id: 'one', timezone: 'America/Los_Angeles', availabilities: [{dayOfWeek:1,startTime:'09:00',endTime:'17:00',buffer:0,isActive:true}], availabilityExceptions: [] as Array<{date:string;closed:boolean;windows:unknown}> };
describe('team scheduling configuration', () => {
  it('requires the host count appropriate for the appointment mode', () => {
    expect(eventTypeSchema.safeParse({...event,hostIds:['one','two']}).success).toBe(false);
    expect(eventTypeSchema.safeParse({...event,mode:'COLLECTIVE'}).success).toBe(false);
    expect(eventTypeSchema.safeParse({...event,mode:'COLLECTIVE',hostIds:['one','two']}).success).toBe(true);
    expect(eventTypeSchema.safeParse({...event,mode:'ROUND_ROBIN',hostIds:['one','one']}).success).toBe(false);
  });
  it('rejects unsafe price, buffer, and timezone values', () => {
    for(const patch of [{priceCents:-1},{priceCents:10.5},{buffer:-1},{timezone:'fake/zone'},{duration:0}]) expect(eventTypeSchema.safeParse({...event,...patch}).success).toBe(false);
  });
  it('normalizes reminder offsets and rejects duplicate intake identifiers', () => {
    expect(eventTypeSchema.parse({...event,reminderMinutes:[60,1440,60]}).reminderMinutes).toEqual([1440,60]);
    const question={id:'topic',label:'Topic',type:'TEXT'};
    expect(eventTypeSchema.safeParse({...event,intakeQuestions:[question,question]}).success).toBe(false);
  });
});
describe('dated working hours', () => {
  it('rejects impossible dates, empty open days, reversed and overlapping windows', () => {
    for(const value of [{date:'2026-02-30',closed:true},{date:'2026-12-07',closed:false,windows:[]},{date:'2026-12-07',closed:false,windows:[{startTime:'17:00',endTime:'09:00'}]},{date:'2026-12-07',closed:false,windows:[{startTime:'09:00',endTime:'12:00'},{startTime:'11:00',endTime:'14:00'}]}])expect(exceptionSchema.safeParse(value).success).toBe(false);
  });
  it('uses the host timezone and overrides regular weekly hours', () => {
    const start=new Date('2026-12-07T18:00:00Z'),end=new Date('2026-12-07T18:30:00Z');
    expect(hostWorkingWindowContains(host,start,end,30)).toBe(true);
    expect(hostWorkingWindowContains({...host,availabilityExceptions:[{date:'2026-12-07',closed:true,windows:[]}]},start,end,30)).toBe(false);
    expect(hostWorkingWindowContains({...host,availabilities:[],availabilityExceptions:[{date:'2026-12-07',closed:false,windows:[{startTime:'10:00',endTime:'11:00'}]}]},start,end,30)).toBe(true);
  });
  it('computes daylight-saving day bounds and rejects a slot crossing the repeated hour', () => {
    const spring=schedulingDayBounds('2026-03-08','America/Los_Angeles');
    const fall=schedulingDayBounds('2026-11-01','America/Los_Angeles');
    expect((spring.end.getTime()-spring.start.getTime())/3600000).toBe(23);
    expect((fall.end.getTime()-fall.start.getTime())/3600000).toBe(25);
    const sunday={...host,availabilities:[{...host.availabilities[0],dayOfWeek:0,startTime:'00:00',endTime:'04:00'}]};
    expect(hostWorkingWindowContains(sunday,new Date('2026-11-01T08:45:00Z'),new Date('2026-11-01T09:15:00Z'),30)).toBe(false);
  });
});
describe('customer intake', () => {
  const questions=[{id:'topic',label:'Topic',type:'SELECT',required:true,options:['Design','Support']},{id:'consent',label:'Consent',type:'CHECKBOX',required:true}];
  it('enforces required choices and boolean consent on the server', () => {
    expect(()=>validateIntakeAnswers(questions,{topic:'Other',consent:true})).toThrow();
    expect(()=>validateIntakeAnswers(questions,{topic:'Design',consent:'true'})).toThrow();
    expect(()=>validateIntakeAnswers(questions,{topic:'Design',consent:false})).toThrow();
    expect(()=>validateIntakeAnswers(questions,{topic:'Design',consent:true,extra:'injected'})).toThrow();
  });
  it('retains labels and answers as a booking snapshot', () => {
    expect(validateIntakeAnswers(questions,{topic:'Design',consent:true})).toEqual([{id:'topic',label:'Topic',type:'SELECT',value:'Design'},{id:'consent',label:'Consent',type:'CHECKBOX',value:true}]);
  });
});
