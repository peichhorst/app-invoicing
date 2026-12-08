'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { buildProductFormPayload, createProductFormValues, formatProductFormError, updateProductFormField, type EditableProduct, type ProductFormValues } from '@/lib/product-form';
import { useRef, useState } from 'react';

const PRODUCT_TYPES = [
  { value: 'ONE_TIME', label: 'One-time' },
  { value: 'SUBSCRIPTION', label: 'Subscription' },
];

const PRODUCT_STATUS = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'ARCHIVED', label: 'Archived' },
];

const INTERVALS = [{ value: 'DAY', label: 'Day' }, { value: 'WEEK', label: 'Week' }, { value: 'MONTH', label: 'Month' }, { value: 'YEAR', label: 'Year' }];

/** Shared product creation and editing, using stable IDs for updates. */
export default function ProductCreateForm({ initialProduct }: { initialProduct?: EditableProduct } = {}) {
  const router = useRouter();
  const isEditing = Boolean(initialProduct);
  const [form, setForm] = useState(() => createProductFormValues(initialProduct));
  const [isSubmitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const firstFieldRef = useRef<HTMLInputElement | null>(null);

  const handleChange = (key: keyof ProductFormValues, value: string) => {
    setForm(previous => updateProductFormField(previous, key, value));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const payload = buildProductFormPayload(form, initialProduct);
      const res = await fetch(initialProduct ? `/api/admin/products/${encodeURIComponent(initialProduct.id)}` : '/api/admin/products', {
        method: initialProduct ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(formatProductFormError(payload?.error, isEditing ? 'Failed to update product' : 'Failed to create product'));
      }
      if (initialProduct) {
        const saved = await res.json();
        router.push(`/dashboard/products/${encodeURIComponent(saved.slug || initialProduct.slug)}`);
        router.refresh();
        return;
      }
      setForm(createProductFormValues());
      firstFieldRef.current?.focus();
      router.refresh();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unexpected error';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-3xl border border-dashed border-zinc-200 bg-zinc-50/80 p-6 shadow-sm">
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-500">{isEditing ? 'Edit product' : 'Create product'}</label>
        <p className="text-sm text-zinc-500">Owners, admins, and superadmins can manage products.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="product-name" className="text-xs font-semibold text-zinc-600">Name</label>
          <input
            id="product-name"
            ref={firstFieldRef}
            type="text"
            value={form.name}
            required
            onChange={(event) => handleChange('name', event.target.value)}
            className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-brand-primary-600 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="product-type" className="text-xs font-semibold text-zinc-600">Type</label>
          <select
            id="product-type"
            value={form.type}
            onChange={(event) => handleChange('type', event.target.value)}
            className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-brand-primary-600 focus:outline-none"
          >
            {PRODUCT_TYPES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="product-status" className="text-xs font-semibold text-zinc-600">Status</label>
          <select
            id="product-status"
            value={form.status}
            onChange={(event) => handleChange('status', event.target.value)}
            className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-brand-primary-600 focus:outline-none"
          >
            {PRODUCT_STATUS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="product-description" className="text-xs font-semibold text-zinc-600">Description</label>
        <textarea id="product-description" value={form.description} rows={3} onChange={(event) => handleChange('description', event.target.value)} className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="product-price" className="text-xs font-semibold text-zinc-600">Price</label>
          <div className="relative mt-1">
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-zinc-500">{form.currency === 'USD' ? '$' : form.currency}</span>
          <input
            id="product-price"
            type="text"
            inputMode="decimal"
            placeholder="0.00"
            value={form.unitAmount}
            required
            onChange={(event) => handleChange('unitAmount', event.target.value)}
            onBlur={() => { if (form.unitAmount && Number.isFinite(Number(form.unitAmount))) handleChange('unitAmount', Number(form.unitAmount).toFixed(2)); }}
            className="w-full rounded-lg border border-zinc-200 bg-white pl-12 pr-3 py-2 text-sm text-zinc-900 focus:border-brand-primary-600 focus:outline-none"
          />
          </div>
        </div>
        {form.type === 'SUBSCRIPTION' && (
        <div>
          <label htmlFor="product-interval" className="text-xs font-semibold text-zinc-600">Interval</label>
          <select
            id="product-interval"
            value={form.interval}
            onChange={(event) => handleChange('interval', event.target.value)}
            className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-brand-primary-600 focus:outline-none"
          >
            <option value="" disabled>Choose interval</option>
            {INTERVALS.map((interval) => (
              <option key={interval.value} value={interval.value}>
                {interval.label}
              </option>
            ))}
          </select>
        </div>
        )}
        {form.type === 'SUBSCRIPTION' && (
        <div>
          <label htmlFor="product-interval-count" className="text-xs font-semibold text-zinc-600">Interval count</label>
          <input
            id="product-interval-count"
            type="number"
            min={1}
            step={1}
            required
            value={form.intervalCount}
            onChange={(event) => handleChange('intervalCount', event.target.value)}
            className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-brand-primary-600 focus:outline-none"
          />
        </div>
        )}
      </div>
      {error && <p role="alert" className="text-xs text-rose-600">{error}</p>}
      {isEditing && <p className="text-sm text-zinc-500">Changes affect future product selections. Existing invoices and recurring schedules keep their saved prices.</p>}
      <div className="flex justify-end gap-3">
        {initialProduct && <Link href={`/dashboard/products/${encodeURIComponent(initialProduct.slug)}`} className="rounded-lg border border-zinc-200 px-4 py-2 text-sm text-zinc-700">Cancel</Link>}
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-primary-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-primary-700 disabled:opacity-60"
        >
          {isSubmitting ? 'Saving...' : isEditing ? 'Save changes' : 'Create product'}
        </button>
      </div>
    </form>
  );
}
