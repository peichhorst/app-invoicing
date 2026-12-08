import Stripe from 'stripe';
import { unstable_cache } from 'next/cache';

/** Read the saved recurring prices on a specific ClientWave platform subscription. */
export function formatSubscriptionRate(subscription: Stripe.Subscription): string | null {
  if (!['active', 'trialing', 'past_due'].includes(subscription.status) ||
      subscription.items.has_more || !subscription.items.data.length) return null;

  const amounts = new Map<string, number>();
  for (const { price, quantity } of subscription.items.data) {
    const recurring = price.recurring;
    if (!recurring || recurring.usage_type === 'metered' || price.billing_scheme !== 'per_unit' ||
        price.transform_quantity || price.unit_amount === null || quantity == null ||
        price.currency !== subscription.currency) return null;
    const interval = recurring.interval_count === 1 ? recurring.interval : `${recurring.interval_count} ${recurring.interval}s`;
    amounts.set(interval, (amounts.get(interval) ?? 0) + price.unit_amount * quantity);
  }
  const currency = subscription.currency.toUpperCase();
  const money = new Intl.NumberFormat('en-US', { style: 'currency', currency });
  const decimals = ['ISK', 'UGX'].includes(currency) ? 2 : money.resolvedOptions().maximumFractionDigits ?? 2;
  return Array.from(amounts, ([interval, amount]) => `${money.format(amount / 10 ** decimals)}/${interval}`).join(' + ');
}

const readSubscriptionRate = unstable_cache(async (subscriptionId: string) => {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: '2026-01-28.clover', timeout: 3500, maxNetworkRetries: 0,
  });
  return formatSubscriptionRate(await stripe.subscriptions.retrieve(subscriptionId));
}, ['sitewide-subscription-rate-v1'], { revalidate: 300 });

export async function getDirectSubscriptionRates(ids: string[]) {
  const rates = new Map<string, string | null>();
  if (!process.env.STRIPE_SECRET_KEY) return rates;
  const subscriptions = [...new Set(ids)];
  for (let offset = 0; offset < subscriptions.length; offset += 6) {
    await Promise.all(subscriptions.slice(offset, offset + 6).map(async id => {
      try {
        rates.set(id, await readSubscriptionRate(id));
      } catch {
        rates.set(id, null);
      }
    }));
  }
  return rates;
}
