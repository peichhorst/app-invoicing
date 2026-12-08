"use client";
import React from 'react';
import Link from 'next/link';
import { InvoiceRevenueContext } from '@/components/invoices/InvoiceRevenueContext';
import { ArrowUpRight, CircleCheck, Clock3, Files } from 'lucide-react';
import { useReportingSummary } from '@/hooks/useReportingSummary';

type InvoiceReportsLiveSummaryProps = {
  companyId?: string | null;
  year?: number;
  month?: number;
  status?: string;
  period?: string;
  includeCompany?: boolean;
};

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const count = new Intl.NumberFormat('en-US');
const percent = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 });
const invoiceCount = (value: number) => `${count.format(value)} ${value === 1 ? 'invoice' : 'invoices'}`;

/** Show live invoice totals with expected revenue alongside paid and unpaid amounts. */
export default function InvoiceReportsLiveSummary({ companyId, year, month, status = 'ALL', period = 'monthly', includeCompany = true }: InvoiceReportsLiveSummaryProps) {
  const { data, error, isLoading, mutate } = useReportingSummary({ year, month, status, period, includeCompany });
  const summary = data?.summary;
  const paid = Number(summary?.paidInvoiceTotal ?? 0);
  const unpaid = Number(summary?.unpaidInvoiceTotal ?? 0);
  const expected = paid + unpaid;
  const share = (amount: number) => `${percent.format(expected > 0 ? amount / expected : 0)} of expected total`;
  const metrics = [
    { label: 'Total Invoices', value: count.format(summary?.totalInvoiceCount ?? 0), detail: 'Your invoice overview', icon: Files, accent: 'bg-zinc-100 text-zinc-600', valueColor: 'text-zinc-900' },
    { label: 'Paid', value: currency.format(paid), detail: invoiceCount(summary?.paidInvoiceCount ?? 0), percentage: share(paid), icon: CircleCheck, accent: 'bg-emerald-50 text-emerald-600', valueColor: 'text-emerald-700' },
    { label: 'Unpaid', value: currency.format(unpaid), detail: invoiceCount(summary?.unpaidInvoiceCount ?? 0), percentage: share(unpaid), icon: Clock3, accent: 'bg-amber-50 text-amber-600', valueColor: 'text-zinc-900' },
    { label: 'Expected Total', value: currency.format(expected), detail: 'Paid + unpaid', icon: ArrowUpRight, accent: 'bg-white/15 text-white', valueColor: 'text-white' },
  ];

  if (!isLoading && !error && !summary) return null;

  return (
    <section aria-labelledby="invoice-summary-heading" className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 px-5 py-4 sm:px-6">
        <h2 id="invoice-summary-heading" className="text-base font-semibold text-zinc-900">Invoice Summary</h2>
        <Link href="/dashboard/reporting" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-primary-700 transition hover:text-brand-primary-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-primary-600">View Reporting<ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" /></Link>
      </div>
      <InvoiceRevenueContext companyId={companyId} />
      {error ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 px-6 py-6 text-sm text-zinc-600">
          <span>Unable to load invoice summary.</span>
          <button type="button" onClick={() => void mutate()} className="font-semibold text-brand-primary-700 underline underline-offset-4">Retry</button>
        </div>
      ) : (
        <>
          {isLoading && <span role="status" className="sr-only">Loading invoice summary</span>}
          <dl aria-busy={isLoading} className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 sm:gap-4 sm:p-4 xl:grid-cols-4">
            {metrics.map(({ label, value, detail, percentage, icon: Icon, accent, valueColor }, index) => (
              <div key={label} className={`min-w-0 rounded-xl p-5 ${index === 3 ? 'bg-brand-primary-700 shadow-sm' : 'border border-zinc-100 bg-white'}`}>
                <dt className="flex items-center justify-between gap-3">
                  <span className={`text-xs font-semibold tracking-wide ${index === 3 ? 'text-white/80' : 'text-zinc-500'}`}>{label}</span>
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${accent}`}><Icon aria-hidden="true" className="h-4 w-4" /></span>
                </dt>
                <dd className="mt-4">
                  {isLoading ? <span aria-hidden="true" className={`block h-8 w-3/4 animate-pulse rounded ${index === 3 ? 'bg-white/20' : 'bg-zinc-100'}`} /> : <span className={`block break-words text-2xl font-semibold tracking-tight tabular-nums [overflow-wrap:anywhere] ${valueColor}`}>{value}</span>}
                  <span className={`mt-2 block text-xs ${index === 3 ? 'text-white/75' : 'text-zinc-500'}`}>{isLoading ? 'Please wait' : detail}</span>
                  {!isLoading && percentage && <span className={`mt-2 inline-flex rounded-full px-2 py-1 text-xs font-medium tabular-nums ${index === 1 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{percentage}</span>}
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </section>
  );
}
