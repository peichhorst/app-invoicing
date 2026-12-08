import Stripe from 'stripe';
import { unstable_cache } from 'next/cache';

/** Resolve the public monthly Pro amount from the same configuration as checkout. */
export async function resolvePublicPlanPrice(): Promise<string | null> {
  try {
    let amount = Number(process.env.PRO_SUBSCRIPTION_PRICE_CENTS ?? 999);
    let currency = 'usd';
    if (process.env.PRO_SUBSCRIPTION_PRICE_ID) {
      if (!process.env.STRIPE_SECRET_KEY) return null;
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
        apiVersion: '2026-01-28.clover', timeout: 3500, maxNetworkRetries: 0,
      });
      const price = await stripe.prices.retrieve(process.env.PRO_SUBSCRIPTION_PRICE_ID);
      if (!price.active || price.unit_amount === null || price.billing_scheme !== 'per_unit' ||
          price.recurring?.interval !== 'month' || price.recurring.interval_count !== 1 ||
          price.recurring.usage_type === 'metered' || price.transform_quantity) return null;
      amount = price.unit_amount;
      currency = price.currency;
    }
    if (!Number.isSafeInteger(amount) || amount <= 0) return null;
    const formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency });
    const decimals = ['isk', 'ugx'].includes(currency) ? 2 : formatter.resolvedOptions().maximumFractionDigits ?? 2;
    return `${formatter.format(amount / 10 ** decimals)} ${currency.toUpperCase()}`;
  } catch {
    // A provider outage must not prevent visitors from opening the landing page.
    return null;
  }
}

export const getPublicPlanPrice = unstable_cache(resolvePublicPlanPrice, ['public-pro-price-v1'], { revalidate: 300 });
