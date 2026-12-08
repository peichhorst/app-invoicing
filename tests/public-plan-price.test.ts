import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const { retrieve } = vi.hoisted(() => ({ retrieve: vi.fn() }));
vi.mock('stripe', () => ({ default: class { prices = { retrieve }; } }));
vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }));
import { resolvePublicPlanPrice } from '../src/services/public-plan-price';

beforeEach(() => {
  vi.stubEnv('PRO_SUBSCRIPTION_PRICE_ID', '');
  vi.stubEnv('PRO_SUBSCRIPTION_PRICE_CENTS', '999');
  vi.stubEnv('STRIPE_SECRET_KEY', 'test-key');
  retrieve.mockReset();
});
afterEach(() => { vi.unstubAllEnvs(); });
const monthly = { active: true, unit_amount: 1900, currency: 'usd', billing_scheme: 'per_unit', recurring: { interval: 'month', interval_count: 1, usage_type: 'licensed' } };

describe('public price agrees with checkout configuration', () => {
  it('shows the configured fallback without calling Stripe', async () => {
    expect(await resolvePublicPlanPrice()).toBe('$9.99 USD');
    expect(retrieve).not.toHaveBeenCalled();
  });
  it('uses the Stripe amount instead of advertising the fallback', async () => {
    vi.stubEnv('PRO_SUBSCRIPTION_PRICE_ID', 'price_test');
    retrieve.mockResolvedValue(monthly);
    expect(await resolvePublicPlanPrice()).toBe('$19.00 USD');
    expect(retrieve).toHaveBeenCalledWith('price_test');
  });
  it.each(['NaN', '-10', '0', '9.99'])('does not advertise invalid configured cents %s', async value => {
    vi.stubEnv('PRO_SUBSCRIPTION_PRICE_CENTS', value);
    expect(await resolvePublicPlanPrice()).toBeNull();
  });
  it('keeps provider failures from breaking the page or publishing a guessed price', async () => {
    vi.stubEnv('PRO_SUBSCRIPTION_PRICE_ID', 'price_test');
    retrieve.mockRejectedValue(new Error('offline'));
    expect(await resolvePublicPlanPrice()).toBeNull();
  });
  it.each([
    { active: false }, { unit_amount: null }, { billing_scheme: 'tiered' },
    { recurring: { interval: 'year', interval_count: 1 } },
    { recurring: { interval: 'month', interval_count: 2 } },
    { recurring: { interval: 'month', interval_count: 1, usage_type: 'metered' } },
  ])('does not label unsupported pricing as a monthly flat price: %j', async change => {
    vi.stubEnv('PRO_SUBSCRIPTION_PRICE_ID', 'price_test');
    retrieve.mockResolvedValue({ ...monthly, ...change });
    expect(await resolvePublicPlanPrice()).toBeNull();
  });
});
