"use client";
import useSWR from 'swr';

type Revenue = { total: number; sinceDate: string | null };
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

/** Reuse the home page's all-time company revenue source, separate from invoice summary totals. */
export function InvoiceRevenueContext({ companyId }: { companyId?: string | null }) {
  const { data, error, isLoading, mutate } = useSWR<Revenue>(
    companyId ? `/api/dashboard/total-revenue?companyId=${encodeURIComponent(companyId)}` : null,
    async (url: string) => {
      const response = await fetch(url, { cache: 'no-store' });
      if (!response.ok) throw new Error('Unable to load total revenue');
      return response.json();
    },
    { refreshInterval: 10000 },
  );
  if (!companyId) return null;
  return (
    <div className="mx-3 mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-zinc-50 px-5 py-4 sm:mx-4 sm:mt-4">
      <div>
        <p className="text-sm font-semibold text-zinc-700">Total Revenue{data?.sinceDate ? ` Since ${new Date(data.sinceDate).toLocaleDateString()}` : ''}</p>
        <p className="mt-1 text-xs text-zinc-500">All-time company revenue{!isLoading && !error && data && !data.sinceDate ? ' ? No paid invoices yet' : ''}</p>
      </div>
      {error ? <div role="alert" className="flex flex-wrap gap-2 text-xs text-zinc-600"><span>Revenue unavailable.</span><button type="button" onClick={() => void mutate()} className="font-semibold text-brand-primary-700 underline">Retry revenue</button></div>
        : isLoading ? <span role="status" className="text-xs text-zinc-500">Loading revenue?</span>
        : <p className="break-words text-2xl font-semibold tracking-tight text-zinc-900 tabular-nums [overflow-wrap:anywhere]">{currency.format(Number(data?.total ?? 0))}</p>}
    </div>
  );
}
