import { describe, expect, it } from 'vitest';
import { getReadinessSummary, type RecordedSuite } from '../src/lib/readiness';

const passed: RecordedSuite = { checkedAt: '2026-11-25T12:00:00Z', passed: 2, total: 2, result: 'passed', failures: [] };
const paymentSuite = 'tests/payments.test.ts';
const webhookSuite = 'tests/webhook.test.ts';

describe('release readiness evidence', () => {
  it('requires all specified suites to pass and counts only the checks shown', () => {
    const report = getReadinessSummary({ [paymentSuite]: passed });
    expect(report.checks.find(c => c.id === 'payment-events')?.result).toBe('unverified');
    expect(report.open).toBe(report.checks.filter(c => c.result !== 'passed').length);
  });
  it('keeps the scope and date of local evidence', () => {
    const { checks } = getReadinessSummary({ [paymentSuite]: passed, [webhookSuite]: passed });
    expect(checks.find(c => c.id === 'payment-events')).toMatchObject({ result: 'passed', environment: 'Local tests', evidenceDate: passed.checkedAt });
    expect(checks.find(c => c.id === 'stripe-lifecycle')?.result).toBe('unverified');
  });
  it('puts a failed check before remaining open checks and identifies the failing case', () => {
    const { checks } = getReadinessSummary({ [paymentSuite]: passed, [webhookSuite]: { ...passed, passed: 1, result: 'failed', failures: ['repeated payment'] } });
    expect(checks[0].id).toBe('payment-events');
    expect(checks[0].evidence).toContain('repeated payment');
    expect(checks.find(c => c.id === 'support-answer')).toMatchObject({ result: 'passed', environment: 'Production', evidenceDate: '2026-11-30' });
  });
  it('keeps partial or empty runs out of the passed group', () => {
    for (const changed of [{ ...passed, passed: 0, total: 0 }, { ...passed, passed: 1 }]) {
      expect(getReadinessSummary({ [paymentSuite]: passed, [webhookSuite]: changed }).checks.find(c => c.id === 'payment-events')?.result).toBe('unverified');
    }
  });
});
