'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

const inventoryStatusOptions = ['DRAFT', 'ACTIVE', 'ARCHIVED', 'SOLD'] as const;
const listingTypeOptions = ['CLASSIFIED', 'FIXED_PRICE', 'AUCTION'] as const;
const visibilityOptions = ['PRIVATE', 'LINK_ONLY', 'EMBEDDED', 'PUBLIC'] as const;
const listingStatusOptions = ['DRAFT', 'PUBLISHED', 'PAUSED', 'CLOSED', 'SOLD', 'EXPIRED'] as const;

const defaultForm = {
  inventoryTitle: '',
  inventoryDescription: '',
  category: '',
  condition: '',
  location: '',
  sku: '',
  vin: '',
  serialNumber: '',
  estimatedValue: '',
  images: '',
  inventoryStatus: 'DRAFT',
  listingSlug: '',
  listingType: 'CLASSIFIED',
  visibility: 'LINK_ONLY',
  listingStatus: 'DRAFT',
  titleOverride: '',
  descriptionOverride: '',
  price: '',
  currency: 'USD',
  contactEnabled: true,
  offerEnabled: false,
  publishedAt: '',
  expiresAt: '',
};

const toMinorUnits = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.round(parsed * 100);
};

export default function ListingCreateForm() {
  const router = useRouter();
  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setField = (key: keyof typeof defaultForm, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const payload = {
        inventoryTitle: form.inventoryTitle.trim(),
        inventoryDescription: form.inventoryDescription.trim() || undefined,
        category: form.category.trim() || undefined,
        condition: form.condition.trim() || undefined,
        location: form.location.trim() || undefined,
        sku: form.sku.trim() || undefined,
        vin: form.vin.trim() || undefined,
        serialNumber: form.serialNumber.trim() || undefined,
        estimatedValue: toMinorUnits(form.estimatedValue),
        images: form.images,
        inventoryStatus: form.inventoryStatus,
        listingSlug: form.listingSlug.trim() || undefined,
        listingType: form.listingType,
        visibility: form.visibility,
        listingStatus: form.listingStatus,
        titleOverride: form.titleOverride.trim() || undefined,
        descriptionOverride: form.descriptionOverride.trim() || undefined,
        price: toMinorUnits(form.price),
        currency: form.currency.trim() || 'USD',
        contactEnabled: form.contactEnabled,
        offerEnabled: form.offerEnabled,
        publishedAt: form.publishedAt ? new Date(form.publishedAt).toISOString() : null,
        expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
      };

      const res = await fetch('/api/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const response = await res.json().catch(() => ({}));
        const nextError = Array.isArray(response?.error)
          ? response.error.map((issue: { message?: string }) => issue.message).filter(Boolean).join(', ')
          : response?.error || 'Failed to create listing';
        throw new Error(nextError);
      }

      const created = await res.json();
      router.push(`/dashboard/listings/${created.id}`);
      router.refresh();
    } catch (err) {
      const nextError = err instanceof Error ? err.message : 'Failed to create listing';
      setError(nextError);
    } finally {
      setSaving(false);
    }
  };

  const isAuction = form.listingType === 'AUCTION';
  const isFixedPrice = form.listingType === 'FIXED_PRICE';

  return (
    <form onSubmit={handleSubmit} className="space-y-6 rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-primary-600">Inventory Item</p>
            <h2 className="text-xl font-semibold text-zinc-900">Item details</h2>
            <p className="text-sm text-zinc-500">
              Capture the actual asset here. Listings can later wrap this item for classified, fixed-price, or auction flows.
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-zinc-800">Title</label>
            <input
              value={form.inventoryTitle}
              onChange={(event) => setField('inventoryTitle', event.target.value)}
              required
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-zinc-800">Description</label>
            <textarea
              value={form.inventoryDescription}
              onChange={(event) => setField('inventoryDescription', event.target.value)}
              rows={5}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-zinc-800">Category</label>
              <input
                value={form.category}
                onChange={(event) => setField('category', event.target.value)}
                placeholder="Camera, trailer, machinery"
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-zinc-800">Condition</label>
              <input
                value={form.condition}
                onChange={(event) => setField('condition', event.target.value)}
                placeholder="Used - good"
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-zinc-800">Location</label>
              <input
                value={form.location}
                onChange={(event) => setField('location', event.target.value)}
                placeholder="Seattle, WA"
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-zinc-800">Estimated value</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.estimatedValue}
                onChange={(event) => setField('estimatedValue', event.target.value)}
                placeholder="2500.00"
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
              />
              <p className="text-xs text-zinc-500">Enter dollar value; it will be stored in cents.</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-zinc-800">SKU</label>
              <input
                value={form.sku}
                onChange={(event) => setField('sku', event.target.value)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-zinc-800">VIN</label>
              <input
                value={form.vin}
                onChange={(event) => setField('vin', event.target.value)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-zinc-800">Serial number</label>
              <input
                value={form.serialNumber}
                onChange={(event) => setField('serialNumber', event.target.value)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-zinc-800">Image URLs</label>
            <textarea
              value={form.images}
              onChange={(event) => setField('images', event.target.value)}
              rows={4}
              placeholder="One image URL per line"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-zinc-800">Inventory status</label>
            <select
              value={form.inventoryStatus}
              onChange={(event) => setField('inventoryStatus', event.target.value)}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
            >
              {inventoryStatusOptions.map((option) => (
                <option key={option} value={option}>
                  {option.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>
        </section>

        <section className="space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-primary-600">Listing</p>
            <h2 className="text-xl font-semibold text-zinc-900">Public wrapper</h2>
            <p className="text-sm text-zinc-500">
              This controls how the inventory item is exposed publicly. `Product` remains the billing catalog and is not used here.
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-zinc-800">Public slug</label>
            <input
              value={form.listingSlug}
              onChange={(event) => setField('listingSlug', event.target.value)}
              placeholder="Optional clean URL segment"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-zinc-800">Listing type</label>
              <select
                value={form.listingType}
                onChange={(event) => setField('listingType', event.target.value)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
              >
                {listingTypeOptions.map((option) => (
                  <option key={option} value={option}>
                    {option.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-zinc-800">Visibility</label>
              <select
                value={form.visibility}
                onChange={(event) => setField('visibility', event.target.value)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
              >
                {visibilityOptions.map((option) => (
                  <option key={option} value={option}>
                    {option.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-zinc-800">Listing status</label>
              <select
                value={form.listingStatus}
                onChange={(event) => setField('listingStatus', event.target.value)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
              >
                {listingStatusOptions.map((option) => (
                  <option key={option} value={option}>
                    {option.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-zinc-800">Currency</label>
              <input
                value={form.currency}
                onChange={(event) => setField('currency', event.target.value)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm uppercase text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-zinc-800">Title override</label>
            <input
              value={form.titleOverride}
              onChange={(event) => setField('titleOverride', event.target.value)}
              placeholder="Optional public title"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-zinc-800">Description override</label>
            <textarea
              value={form.descriptionOverride}
              onChange={(event) => setField('descriptionOverride', event.target.value)}
              rows={4}
              placeholder="Optional public-facing description"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-zinc-800">
                {isAuction ? 'Starting price' : 'Price'}
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={(event) => setField('price', event.target.value)}
                placeholder={isFixedPrice ? 'Required for fixed-price' : 'Optional'}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
              />
              <p className="text-xs text-zinc-500">Enter dollar value; it will be stored in cents.</p>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-zinc-800">Expires at</label>
              <input
                type="datetime-local"
                value={form.expiresAt}
                onChange={(event) => setField('expiresAt', event.target.value)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-zinc-800">Published at</label>
              <input
                type="datetime-local"
                value={form.publishedAt}
                onChange={(event) => setField('publishedAt', event.target.value)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex items-start gap-3 rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3">
              <input
                type="checkbox"
                checked={form.contactEnabled}
                onChange={(event) => setField('contactEnabled', event.target.checked)}
                className="mt-1 h-4 w-4 rounded border-zinc-300 text-brand-primary-600 focus:ring-brand-primary-500"
              />
              <span>
                <span className="block text-sm font-semibold text-zinc-900">Contact enabled</span>
                <span className="block text-xs text-zinc-500">Show the inquiry placeholder on the public page.</span>
              </span>
            </label>
            <label className="flex items-start gap-3 rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3">
              <input
                type="checkbox"
                checked={form.offerEnabled}
                onChange={(event) => setField('offerEnabled', event.target.checked)}
                className="mt-1 h-4 w-4 rounded border-zinc-300 text-brand-primary-600 focus:ring-brand-primary-500"
              />
              <span>
                <span className="block text-sm font-semibold text-zinc-900">Offers enabled</span>
                <span className="block text-xs text-zinc-500">Reserve a future offer flow without taking payments yet.</span>
              </span>
            </label>
          </div>
        </section>
      </div>

      {error && <p className="text-sm text-rose-600">{error}</p>}

      <div className="flex items-center justify-end gap-3 border-t border-zinc-200 pt-4">
        <Link
          href="/dashboard/listings"
          className="inline-flex items-center justify-center rounded-lg border border-zinc-200 px-4 py-2 text-sm font-semibold text-zinc-700 shadow-sm transition hover:bg-zinc-50"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center rounded-lg bg-brand-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-primary-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Create Listing'}
        </button>
      </div>
    </form>
  );
}
