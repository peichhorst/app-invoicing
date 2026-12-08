import { z } from 'zod';

export type InvoiceProductOption = {
  id: string;
  name: string;
  description: string | null;
  unitAmount: number;
  currency: string;
  type?: string;
  interval?: string | null;
  intervalCount?: number | null;
};

export const recurringItemSchema = z.object({
  productId: z.string().trim().min(1).nullable().optional(),
  name: z.string().min(1),
  description: z.string().nullable().optional(),
  quantity: z.number().int().positive(),
  unitPrice: z.number().finite().nonnegative(),
  taxRate: z.number().finite().nonnegative().nullable().optional(),
});
export type RecurringItemSnapshot = z.infer<typeof recurringItemSchema>;

/** Store invoice prices rather than looking up changing catalog prices each cycle. */
export function snapshotRecurringItems(items: Array<{
  productId?: string | null; name: string; description?: string | null;
  quantity: number; unitPrice: unknown; taxRate?: unknown;
}>): RecurringItemSnapshot[] {
  return z.array(recurringItemSchema).min(1).parse(items.map((item) => ({
    productId: item.productId || null,
    name: item.name,
    description: item.description ?? null,
    quantity: item.quantity,
    unitPrice: Number(item.unitPrice),
    taxRate: item.taxRate == null ? null : Number(item.taxRate),
  })));
}

/** Legacy schedules retain their amount; malformed saved templates must fail closed. */
export function resolveRecurringItems(schedule: { items?: unknown; title: string; amount: unknown }): RecurringItemSnapshot[] {
  if (schedule.items != null) return z.array(recurringItemSchema).min(1).parse(schedule.items);
  return snapshotRecurringItems([{
    name: schedule.title,
    description: `Recurring payment for ${schedule.title}`,
    quantity: 1,
    unitPrice: schedule.amount,
    taxRate: null,
  }]);
}

/** Product prices are stored in cents; invoice editors currently bill in USD. */
export function productLineValues(product: InvoiceProductOption) {
  if (product.currency.toLowerCase() !== 'usd') throw new Error('Invoices currently support USD products only.');
  if (!Number.isSafeInteger(product.unitAmount) || product.unitAmount < 0) throw new Error('Invalid product price.');
  return {
    productId: product.id,
    description: product.description ? `${product.name} - ${product.description}` : product.name,
    unitPrice: product.unitAmount / 100,
  };
}

export type InvoiceProductInterval = 'day' | 'week' | 'month' | 'quarter' | 'year';

/** Map catalog cadence to an exact supported invoice schedule, never silently shorten it. */
export function productInvoiceInterval(product: Pick<InvoiceProductOption, 'interval' | 'intervalCount'>): InvoiceProductInterval | null {
  const count = product.intervalCount ?? 1;
  if (product.interval === 'MONTH' && count === 3) return 'quarter';
  if (product.interval === 'MONTH' && count === 12) return 'year';
  if (count !== 1) return null;
  const interval = product.interval?.toLowerCase();
  return interval === 'day' || interval === 'week' || interval === 'month' || interval === 'year' ? interval : null;
}

/** Match product billing type and, once selected, the shared recurring cadence. */
export function compatibleInvoiceProducts(products: InvoiceProductOption[], recurring: boolean, interval?: string | null) {
  return products.filter(product => product.currency.toLowerCase() === 'usd' && (recurring
    ? product.type === 'SUBSCRIPTION' && Boolean(productInvoiceInterval(product)) && (!interval || productInvoiceInterval(product) === interval)
    : product.type === 'ONE_TIME'));
}
