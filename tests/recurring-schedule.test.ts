import {describe,it,expect} from 'vitest';import {nextRecurringOccurrence} from '@/lib/recurring-schedule';
const local=(value:string)=>new Date(`${value}T12:00:00`);const date=(value:Date)=>`${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,'0')}-${String(value.getDate()).padStart(2,'0')}`;
describe('recurring product schedule dates',()=>{
 it.each([['2026-01-31','month',31,'2026-02-28'],['2024-01-31','month',31,'2024-02-29'],['2026-01-31','quarter',31,'2026-04-30'],['2024-02-29','year',29,'2025-02-28'],['2026-11-24','day',null,'2026-11-25']])('advances %s by %s safely', (from,interval,day,expected)=>{expect(date(nextRecurringOccurrence(local(from as string),interval as string,day as number|null))).toBe(expected);});
 it('uses ISO weekday seven for Sunday and always advances',()=>{expect(date(nextRecurringOccurrence(local('2026-11-22'),'week',null,7))).toBe('2026-11-29');expect(date(nextRecurringOccurrence(local('2026-11-22'),'week',null,1))).toBe('2026-11-23');});
 it('rejects unsupported cadence instead of generating incorrect charges',()=>{expect(()=>nextRecurringOccurrence(local('2026-11-24'),'invalid')).toThrow();});
});
