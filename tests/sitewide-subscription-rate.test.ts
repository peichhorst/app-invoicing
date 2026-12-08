import { expect, it } from 'vitest';
import type Stripe from 'stripe';
import { formatSubscriptionRate } from '@/services/sitewide-subscription-rate';

function subscription(usage = 'licensed') {
  return { status: 'active', currency: 'usd', items: { has_more: false, data: [{
    quantity: 2, price: { billing_scheme: 'per_unit', unit_amount: 1750, currency: 'usd',
      recurring: { interval: 'month', interval_count: 3, usage_type: usage } },
  }] } } as unknown as Stripe.Subscription;
}

it('uses the subscribed item price, quantity and interval', () => {
  expect(formatSubscriptionRate(subscription())).toBe('$35.00/3 months');
});
it('omits a fixed rate for usage billing', () => {
  expect(formatSubscriptionRate(subscription('metered'))).toBeNull();
});
