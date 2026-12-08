import { describe, expect, it } from 'vitest';
import {
  createManualProSubscriptionId,
  describePlan,
  getCurrentPlan,
  isManualProSubscriptionId,
} from '@/lib/plan';

describe('plan helpers', () => {
  it('accepts ISO string trial dates', () => {
    const future = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const plan = describePlan({
      id: 'user-1',
      role: 'USER',
      planTier: 'PRO_TRIAL',
      proTrialEndsAt: future,
    });

    expect(plan.planTier).toBe('PRO_TRIAL');
    expect(plan.isTrialActive).toBe(true);
  });

  it('does not throw on invalid trial dates', () => {
    expect(() =>
      describePlan({
        id: 'user-2',
        role: 'USER',
        planTier: 'PRO_TRIAL',
        proTrialEndsAt: 'not-a-date',
      }),
    ).not.toThrow();

    const plan = describePlan({
      id: 'user-2',
      role: 'USER',
      planTier: 'PRO_TRIAL',
      proTrialEndsAt: 'not-a-date',
    });

    expect(plan.isTrialActive).toBe(false);
    expect(plan.isInGracePeriod).toBe(false);
    expect(plan.effectiveTier).toBe('FREE');
  });

  it('inherits an active Pro Trial from the workspace owner', () => {
    const future = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const plan = describePlan({
      id: 'member-1',
      role: 'USER',
      planTier: 'FREE',
      planOwner: {
        id: 'owner-1',
        role: 'OWNER',
        planTier: 'PRO_TRIAL',
        proTrialEndsAt: future,
      },
    });

    expect(plan.planTier).toBe('PRO_TRIAL');
    expect(plan.effectiveTier).toBe('PRO');
    expect(plan.isTrialActive).toBe(true);
  });

  it('does not grant Pro access for an expired inherited trial beyond grace', () => {
    const expired = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString();

    const plan = describePlan({
      id: 'member-2',
      role: 'ADMIN',
      planTier: 'FREE',
      planOwner: {
        id: 'owner-2',
        role: 'OWNER',
        planTier: 'PRO_TRIAL',
        proTrialEndsAt: expired,
      },
    });

    expect(plan.planTier).toBe('PRO_TRIAL');
    expect(plan.effectiveTier).toBe('FREE');
    expect(plan.isTrialActive).toBe(false);
    expect(plan.isInGracePeriod).toBe(false);
  });

  it('creates a distinct manual Pro marker for each workspace owner', () => {
    const first = createManualProSubscriptionId('owner-1');
    const second = createManualProSubscriptionId('owner-2');

    expect(first).not.toBe(second);
    expect(isManualProSubscriptionId(first)).toBe(true);
    expect(isManualProSubscriptionId(second)).toBe(true);
    expect(isManualProSubscriptionId('sub_123')).toBe(false);
  });

  it('keeps legacy manual Pro markers active', async () => {
    expect(isManualProSubscriptionId('ALWAYS')).toBe(true);
    expect(isManualProSubscriptionId('1')).toBe(true);

    const plan = await getCurrentPlan({
      id: 'owner-legacy',
      role: 'OWNER',
      planTier: 'PRO',
      stripeSubscriptionId: 'ALWAYS',
    });

    expect(plan.effectiveTier).toBe('PRO');
    expect(plan.subscriptionStatus).toBe('admin_granted');
  });
});

it('keeps manual Pro free of invented trial deadlines',()=>{const plan=describePlan({id:'manual',planTier:'PRO',createdAt:new Date('2020-01-01T00:00:00Z'),stripeSubscriptionId:'ADMIN_GRANTED:manual'});expect(plan.effectiveTier).toBe('PRO');expect(plan.trialEndsAt).toBeUndefined();expect(plan.graceEndsAt).toBeUndefined();});
