'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

function normalizeWebsiteUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error('Enter a website URL.');
  }
  const candidate = trimmed.includes('://') ? trimmed : `https://${trimmed}`;
  const parsed = new URL(candidate);
  if (!parsed.hostname) {
    throw new Error('Enter a valid website URL.');
  }
  return parsed;
}

function deriveCompanyName(hostname: string) {
  return hostname.replace(/^www\./i, '');
}

export default function ManualWebsiteAuditEntry() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState<{ id: string; company: string } | null>(null);
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setSaved(null);
    setError(null);

    try {
      const parsed = normalizeWebsiteUrl(url);
      const normalizedUrl = parsed.toString().replace(/\/+$/, '');
      const fallbackCompanyName = deriveCompanyName(parsed.hostname);

      const response = await fetch('/api/search-opportunities/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: normalizedUrl }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error || 'Unable to audit website.');
      }

      const companyName = payload?.audit?.companyName || fallbackCompanyName;
      if (typeof payload?.opportunity?.id !== 'string') throw new Error('The saved audit could not be opened.');
      setUrl('');
      setSaved({ id: payload.opportunity.id, company: companyName });
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Unable to audit website.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
      <div className="mb-4 space-y-1">
        <h2 className="text-xl font-semibold text-zinc-900">Manual Website Audit</h2>
        <p className="text-sm text-zinc-500">
          Enter a company website to see what you could improve and save a report for follow-up.
        </p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="flex flex-col gap-3 md:flex-row">
          <input
            type="text"
            aria-label="Company website"
            required
            inputMode="url"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="example.com or https://example.com"
            className="w-full rounded-2xl border border-zinc-200 px-4 py-3 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center rounded-2xl bg-brand-primary-600 px-5 py-3 text-sm font-semibold text-[var(--color-brand-contrast)] shadow-sm transition hover:bg-brand-primary-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Auditing...' : 'Audit Website'}
          </button>
        </div>
        {saved && (
          <p role="status" className="text-sm text-emerald-700">
            Saved audit for {saved.company}.{' '}
            <Link className="font-semibold underline" href={'/dashboard/opportunities/' + saved.id}>View report</Link>
          </p>
        )}
        {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
      </form>
      <Link href="/dashboard/opportunities/website-search"
        className="mt-4 inline-block text-sm font-medium text-brand-primary-700 hover:underline">
        Website Search Campaigns
      </Link>
    </div>
  );
}
