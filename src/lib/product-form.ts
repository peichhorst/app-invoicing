export type EditableProduct = {
  id: string; name: string; slug: string; description?: string | null;
  type: string; status: string; unitAmount: number; currency: string;
  interval?: string | null; intervalCount?: number | null;
  tags: string[]; features: string[];
};

/** Populate the shared create/edit form with catalog cents displayed as a decimal price. */
export function createProductFormValues(product?: EditableProduct) {
  return {
    name: product?.name ?? '', slug: product?.slug ?? '', description: product?.description ?? '',
    type: product?.type ?? 'SUBSCRIPTION', status: product?.status ?? 'ACTIVE',
    unitAmount: product ? (product.unitAmount / 100).toFixed(2) : '', currency: product?.currency.toUpperCase() ?? 'USD',
    interval: product ? product.interval ?? '' : 'MONTH',
    intervalCount: product ? (product.intervalCount == null ? '' : String(product.intervalCount)) : '1',
    tags: product?.tags.join(', ') ?? '', features: product?.features.join('\n') ?? '',
  };
}
export type ProductFormValues = ReturnType<typeof createProductFormValues>;

/** Clear subscription scheduling when switching to a one-time product. */
export function updateProductFormField(form: ProductFormValues, key: keyof ProductFormValues, value: string): ProductFormValues {
  if (key === 'unitAmount') {
    const price = value.replace(/[$,\s]/g, '');
    return /^\d*(?:\.\d{0,2})?$/.test(price) ? { ...form, unitAmount: price } : form;
  }
  if (key === 'type') return { ...form, type: value, interval: value === 'SUBSCRIPTION' ? form.interval || 'MONTH' : '', intervalCount: value === 'SUBSCRIPTION' ? form.intervalCount || '1' : '' };
  return { ...form, [key]: value };
}

/** Preserve unchanged list values (including commas) and nullable one-time fields. */
export function buildProductFormPayload(form: ProductFormValues, product?: EditableProduct) {
  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(form.unitAmount)) throw new Error('Enter a valid price with up to two decimal places.');
  const cents = Math.round(Number(form.unitAmount) * 100);
  if (!Number.isSafeInteger(cents)) throw new Error('Price is too large.');
  return {
    name: form.name.trim(), slug: form.slug.trim() || product?.slug || undefined,
    description: form.description.trim() || null, type: form.type, status: form.status,
    unitAmount: cents, currency: form.currency.trim() || 'USD',
    interval: form.type === 'SUBSCRIPTION' ? form.interval || null : null,
    intervalCount: form.type === 'SUBSCRIPTION' ? Number(form.intervalCount) : null,
    tags: product && form.tags === product.tags.join(', ') ? product.tags : form.tags.split(',').map(value => value.trim()).filter(Boolean),
    features: product && form.features === product.features.join('\n') ? product.features : form.features.split(/\r?\n/).map(value => value.trim()).filter(Boolean),
  };
}

/** Turn API validation issues into readable form errors. */
export function formatProductFormError(error: unknown, fallback: string): string {
  if (typeof error === 'string' && error.trim()) return error;
  if (Array.isArray(error)) {
    const messages = error.flatMap(issue => issue && typeof issue === 'object' && typeof issue.message === 'string' ? [issue.message] : []);
    if (messages.length) return messages.join('; ');
  }
  return fallback;
}
