import recordedTests from './readiness-test-results.json';

type Result = 'failed' | 'reported' | 'unverified' | 'passed';
type Environment = 'Production' | 'Stripe test mode' | 'Local tests';

export type ReadinessCheck = {
  id: string;
  title: string;
  environment: Environment;
  result: Result;
  evidenceDate: string | null;
  evidence: string;
  action: string;
  expected: string;
  sources: string[];
};

type ManualCheck = Omit<ReadinessCheck, 'sources'> & { source?: string };

const manualChecks: ManualCheck[] = [
  {
    id: 'support-answer', title: 'Can a customer follow the answer from support chat?',
    environment: 'Production', result: 'passed', evidenceDate: '2026-11-30',
    evidence: 'All six anonymized customer questions passed against the live support endpoint on November 30: both pricing questions, ticketing integration, support ticketing, ticketing API and technical support. Answers included verified navigation or capability limits and specific follow-up questions. Local replay and provider-failure tests also passed.',
    action: 'Replay the customer’s question with identifying details removed. Compare the reply with the steps that work for the customer’s role.',
    expected: 'The reply names the correct screen, the action to take, and the result. If a detail is missing, it asks a specific follow-up question.',
    source: 'Anonymized live /api/chat replay verified November 30, 2026; tests/support-chat.test.ts',
  },
  {
    id: 'signup-inbox', title: 'Can a new customer confirm their email and start setup?',
    environment: 'Production', result: 'unverified', evidenceDate: null,
    evidence: 'The inbox screen was checked in production on Nov 25. Delivery to a real inbox and the full trip back to onboarding still need a recorded check.',
    action: 'Register a designated test account using a mailbox you control. Open the message and click Confirm email once.',
    expected: 'Setup opens for the new account and Sitewide Users shows Confirmed for the same address.',
  },
  {
    id: 'invoice-delivery', title: 'Does a customer receive the right invoice?',
    environment: 'Production', result: 'unverified', evidenceDate: null,
    evidence: 'No end-to-end delivery result is recorded here for a customer invoice.',
    action: 'Create a test client with a mailbox you control. Send it an invoice, open the email, and follow the invoice link.',
    expected: 'The recipient, invoice number, line items, and total match the saved invoice. The customer can open it without an administrator login.',
  },
  {
    id: 'stripe-lifecycle', title: 'Do a payment and refund reach the invoice?',
    environment: 'Stripe test mode', result: 'unverified', evidenceDate: null,
    evidence: 'The local webhook suites exercise simulated events. A processor-to-invoice test run is still needed.',
    action: 'In a Stripe test workspace, pay a test invoice, issue a partial refund, then refund the balance. Check the invoice after each event.',
    expected: 'The invoice shows Paid, Partially refunded, then Refunded. The final refunded amount equals the original payment.',
  },
  {
    id: 'booking-delivery', title: 'Does a booking reach the host and customer?',
    environment: 'Production', result: 'unverified', evidenceDate: null,
    evidence: 'No end-to-end result is recorded here for booking email and Google Calendar delivery.',
    action: 'Use a test host with Google Calendar connected. Book an available slot through its public page, then reschedule it.',
    expected: 'The customer receives the booking details. One calendar event moves to the new time, and the original slot becomes available.',
  },
  {
    id: 'database', title: 'Can the live app reach its database?',
    environment: 'Production', result: 'passed', evidenceDate: '2026-11-25',
    evidence: 'The production health endpoint returned HTTP 200 with ok set to true after running a database query.',
    action: 'Repeat the database health check after the next release.',
    expected: 'The endpoint returns HTTP 200 and ok is true.',
    source: 'www.clientwave.app/api/health/db',
  },
];

type SuiteCheck = Pick<ReadinessCheck, 'id' | 'title' | 'expected'> & { suites: string[]; failureAction?: string };

export const suiteChecks: SuiteCheck[] = [
  { id: 'auth-rules', title: 'Email verification and session access', suites: ['email-verification-route', 'auth-session-confirmation'],
    expected: 'Valid proof opens a session. Expired proof and ordinary sessions for unconfirmed users are rejected.' },
  { id: 'invoice-products', title: 'Products on one-time and recurring invoices', suites: ['invoice-product-compatibility'],
    expected: 'One-time invoices offer one-time products. Recurring products follow a compatible billing interval.' },
  { id: 'payment-events', title: 'Payment updates and duplicate Stripe events', suites: ['webhook', 'payments'],
    expected: 'A repeated payment event does not duplicate the payment. The invoice status reflects the amount paid.' },
  { id: 'refund-events', title: 'Partial and full refund calculations', suites: ['refund-webhook'],
    failureAction: 'Check that the handler reads the charge ID from a full-refund event and saves the refund. Compare the saved amount with the payment schema, then rerun the refund suite.',
    expected: 'Partial refunds accumulate correctly and a full refund is recognized when the refunded amount reaches the payment total.' },
  { id: 'booking-conflicts', title: 'Booking conflicts and calendar availability', suites: ['scheduling-booking-routes'],
    expected: 'An unavailable slot is rejected. An accepted reservation saves the booking and queues its notifications.' },
];

export type RecordedSuite = {
  checkedAt: string;
  result: 'passed' | 'failed' | 'unverified';
  passed: number;
  total: number;
  failures: string[];
};

const priority: Record<Result, number> = { failed: 0, reported: 1, unverified: 2, passed: 3 };

/** Summarize dated observations and named test runs. Every check retains its own scope. */
export function getReadinessSummary(results: Record<string, RecordedSuite> = recordedTests as Record<string, RecordedSuite>) {
  const checks: ReadinessCheck[] = manualChecks.map(({ source, ...check }) => ({
    ...check, sources: source ? [source] : [],
  }));
  for (const check of suiteChecks) {
    const sources = check.suites.map(name => `tests/${name}.test.ts`);
    const runs = sources.map(file => results[file]);
    const failed = runs.find(run => run?.result === 'failed');
    const complete = runs.every(run => run?.result === 'passed' && run.total > 0 && run.passed === run.total);
    const result = failed ? 'failed' : complete ? 'passed' : 'unverified';
    const firstFailure = failed?.failures[0];
    const evidence = failed
      ? failed.total ? `${failed.passed} of ${failed.total} cases passed in the failing suite.${firstFailure ? ' One failing case was “' + firstFailure + '”.' : ''}` : 'The test suite could not start. This workflow still needs a completed run.'
      : complete
        ? `All ${runs.reduce((sum, run) => sum + run.passed, 0)} local test cases passed using test data.`
        : 'A complete passing run has yet to be recorded for these test files.';
    const evidenceDate = failed?.checkedAt ?? (complete ? runs.map(run => run.checkedAt).sort()[0] : null);
    checks.push({
      id: check.id, title: check.title, expected: check.expected, environment: 'Local tests',
      result, evidenceDate, evidence, sources,
      action: failed
        ? (check.failureAction ?? `Run pnpm exec vitest run ${sources.join(' ')}. Inspect the failing case, then rerun the readiness checks.`)
        : complete ? 'Rerun these tests after changing this workflow.' : 'Run pnpm readiness:check to record a result.',
    });
  }
  checks.sort((a, b) => priority[a.result] - priority[b.result]);
  return { checks, open: checks.filter(check => check.result !== 'passed').length };
}

export type ReadinessSummary = ReturnType<typeof getReadinessSummary>;
