'use client';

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
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setMessage(null);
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
      const score = typeof payload?.audit?.score === 'number' ? payload.audit.score : null;
      const findings = Array.isArray(payload?.audit?.findings) ? payload.audit.findings : [];
      const topFinding = findings[0]?.message ? String(findings[0].message) : null;

      setUrl('');
      setMessage(
        score !== null
          ? `Saved ${companyName} with audit score ${score}/100.${topFinding ? ` ${topFinding}` : ''}`
          : `Saved ${companyName} as a website-audit opportunity.`,
      );
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('search-opportunity-created'));
      }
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
          Paste a company website to save it as a `Website Audit` opportunity for review and follow-up.
        </p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="flex flex-col gap-3 md:flex-row">
          <input
            type="text"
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
        {message && <p className="text-sm text-emerald-700">{message}</p>}
        {error && <p className="text-sm text-rose-600">{error}</p>}
      </form>
    </div>
  );
}
