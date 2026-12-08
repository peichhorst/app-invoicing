import prisma from '@/lib/prisma';
import { productInvoiceInterval } from '@/lib/invoice-products';

/** Reject broken product references before creating or replacing any invoice lines. */
export async function validateInvoiceProducts(items: Array<{ productId?: string | null }>, billing?: { recurring: boolean; interval?: string | null; preservedProductIds?: string[] }) {
  const ids = [...new Set(items.map((item) => item.productId).filter((id): id is string => Boolean(id)))];
  if (!ids.length) return;
  const products = await prisma.product.findMany({ where: { id: { in: ids } } });
  const valid = new Set(products.filter((product) => product.currency.toLowerCase() === 'usd').map((product) => product.id));
  if (ids.some((id) => !valid.has(id))) throw new Error('Selected product is unavailable or is not priced in USD.');
  if (!billing) return;
  for (const product of products) {
    if (billing.preservedProductIds?.includes(product.id)) continue;
    if (!billing.recurring && product.type !== 'ONE_TIME') throw new Error('One-time invoices can only use one-time products.');
    if (billing.recurring) {
      const interval = productInvoiceInterval(product);
      if (product.type !== 'SUBSCRIPTION' || !interval) throw new Error('Recurring invoices require subscription products with a supported billing interval.');
      if (interval !== billing.interval) throw new Error('All subscription products must match the invoice billing interval.');
    }
  }
}
