'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

const DEFAULT_DISCOVERY_PROVIDER = process.env.NEXT_PUBLIC_WEBSITE_DISCOVERY_PROVIDER || 'unconfigured';

export default function WebsiteSearchCampaignCreateForm() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('');
  const [location, setLocation] = useState('');
  const [keywords, setKeywords] = useState('');
  const [maxDomains, setMaxDomains] = useState('25');
  const [discoveryProvider, setDiscoveryProvider] = useState(DEFAULT_DISCOVERY_PROVIDER);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/website-search-campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          industry,
          location,
          keywords,
          maxDomains: Number(maxDomains),
          discoveryProvider,
        }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error || 'Unable to create website search campaign.');
      }

      router.push(`/dashboard/opportunities/website-search/${payload.id}`);
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Unable to create website search campaign.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="grid gap-4 rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold text-zinc-900">New Website Search Campaign</h2>
        <p className="text-sm text-zinc-500">
          Phase 2 only creates the campaign control plane. Discovery, validation, and auditing wire up next.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="grid gap-2 text-sm text-zinc-700">
          <span className="font-medium">Campaign Name</span>
          <input
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="San Diego Plumbing Audit Targets"
            className="rounded-2xl border border-zinc-200 px-4 py-3 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
          />
        </label>
        <label className="grid gap-2 text-sm text-zinc-700">
          <span className="font-medium">Industry</span>
          <input
            required
            value={industry}
            onChange={(event) => setIndustry(event.target.value)}
            placeholder="Plumber"
            className="rounded-2xl border border-zinc-200 px-4 py-3 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
          />
        </label>
        <label className="grid gap-2 text-sm text-zinc-700">
          <span className="font-medium">Location</span>
          <input
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            placeholder="San Diego, CA"
            className="rounded-2xl border border-zinc-200 px-4 py-3 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
          />
        </label>
        <label className="grid gap-2 text-sm text-zinc-700">
          <span className="font-medium">Maximum Domains</span>
          <input
            type="number"
            min={1}
            max={50}
            value={maxDomains}
            onChange={(event) => setMaxDomains(event.target.value)}
            className="rounded-2xl border border-zinc-200 px-4 py-3 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
          />
        </label>
      </div>

      <label className="grid gap-2 text-sm text-zinc-700">
        <span className="font-medium">Optional Keywords</span>
        <textarea
          rows={3}
          value={keywords}
          onChange={(event) => setKeywords(event.target.value)}
          placeholder="emergency plumbing, drain cleaning"
          className="rounded-2xl border border-zinc-200 px-4 py-3 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
        />
      </label>

      <label className="grid gap-2 text-sm text-zinc-700">
        <span className="font-medium">Discovery Provider</span>
        <input
          required
          value={discoveryProvider}
          onChange={(event) => setDiscoveryProvider(event.target.value)}
          className="rounded-2xl border border-zinc-200 px-4 py-3 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
        />
      </label>

      {error ? <p className="text-sm text-rose-600">{error}</p> : null}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center rounded-2xl bg-brand-primary-600 px-5 py-3 text-sm font-semibold text-[var(--color-brand-contrast)] shadow-sm transition hover:bg-brand-primary-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Creating...' : 'Create Campaign'}
        </button>
      </div>
    </form>
  );
}
