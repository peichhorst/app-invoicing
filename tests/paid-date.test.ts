import { describe, it, expect } from 'vitest';
import { paidDateInputValue, paidDateInputToIso, parsePaidDate } from '@/lib/paid-date';
describe('paid calendar dates', () => {
 it('round trips the selected local date', () => { expect(paidDateInputValue(paidDateInputToIso('2026-11-20'))).toBe('2026-11-20'); });
 it('accepts leap days and date-only API input', () => { expect(parsePaidDate('2024-02-29')?.toISOString()).toBe('2024-02-29T12:00:00.000Z'); });
 it.each(['2026-02-29','2026-11-31','2026-13-01','', 'nonsense',null,123])('rejects invalid input %s', value => { expect(parsePaidDate(value)).toBeNull(); });
 it('rejects invalid picker dates', () => { expect(()=>paidDateInputToIso('2026-02-30')).toThrow(); });
 it('preserves ISO timestamps', () => { expect(parsePaidDate('2026-11-20T12:00:00-08:00')?.toISOString()).toBe('2026-11-20T20:00:00.000Z'); });
});
