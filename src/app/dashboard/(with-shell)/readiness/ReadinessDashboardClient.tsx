"use client";

import { Download, FileDown, Printer } from 'lucide-react';
import type { ReadinessCheck, ReadinessSummary } from '@/lib/readiness';

const resultLabels: Record<ReadinessCheck['result'], string> = {
  failed: 'Check failed', reported: 'Issue reported', unverified: 'Needs verification', passed: 'Passed',
};

const colors = {
  failed: 'bg-red-100 text-red-900', reported: 'bg-amber-100 text-amber-900',
  unverified: 'bg-zinc-100 text-zinc-700', passed: 'bg-emerald-100 text-emerald-900',
};

function formatDate(value: string) {
  const dateOnly = value.length === 10;
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric', month: 'short', day: 'numeric', timeZone: dateOnly ? 'UTC' : 'America/Los_Angeles',
  }).format(new Date(dateOnly ? value + 'T00:00:00Z' : value));
}

function CheckCard({ check }: { check: ReadinessCheck }) {
  return (
    <article id={check.id} aria-labelledby={check.id + '-title'} className="scroll-mt-20 break-inside-avoid rounded-xl border border-zinc-200 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <h3 id={check.id + '-title'} className="text-base font-semibold text-zinc-900">{check.title}</h3>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${colors[check.result]}`}>{resultLabels[check.result]}</span>
      </div>
      <p className="mt-1 text-xs font-medium text-zinc-600">
        {check.environment}{check.evidenceDate && <> · <time dateTime={check.evidenceDate}>{formatDate(check.evidenceDate)}</time></>}
      </p>
      <p className="mt-3 text-sm leading-6 text-zinc-700">{check.evidence}</p>
      <dl className="mt-3 grid gap-3 rounded-lg bg-zinc-50 p-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="font-semibold text-zinc-900">{check.result === 'passed' ? 'When to recheck' : 'Next action'}</dt>
          <dd className="mt-1 break-words leading-5 text-zinc-700">{check.action}</dd>
        </div>
        <div>
          <dt className="font-semibold text-zinc-900">Pass when</dt>
          <dd className="mt-1 leading-5 text-zinc-700">{check.expected}</dd>
        </div>
      </dl>
      {check.sources.length > 0 && <p className="mt-3 break-words text-xs text-zinc-600">
        <span className="font-semibold">Evidence source</span> · {check.sources.join(', ')}
      </p>}
    </article>
  );
}

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ReadinessDashboardClient({ summary }: { summary: ReadinessSummary }) {
  const open = summary.checks.filter(check => check.result !== 'passed');
  const passed = summary.checks.filter(check => check.result === 'passed');
  const first = open[0];
  const buttonStyle = 'inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50';

  function exportReport(format: 'csv' | 'json') {
    const exportedAt = new Date().toISOString();
    const name = `readiness-${exportedAt.slice(0, 10)}.${format}`;
    if (format === 'json') {
      download(name, JSON.stringify({ exportedAt, ...summary }, null, 2), 'application/json');
      return;
    }
    const rows = [
      ['Check', 'Result', 'Environment', 'Evidence date', 'What we know', 'Next action', 'Pass when', 'Evidence source'],
      ...summary.checks.map(c => [c.title, resultLabels[c.result], c.environment, c.evidenceDate ?? '', c.evidence, c.action, c.expected, c.sources.join(', ')]),
    ];
    const csv = rows.map(row => row.map(cell => '"' + cell.replace(/"/g, '""') + '"').join(',')).join('\r\n');
    download(name, csv, 'text/csv;charset=utf-8');
  }

  return (
    <div className="space-y-7">
      <section className="rounded-2xl border border-brand-primary-200 bg-white p-5 shadow-sm" aria-label="Readiness summary">
        <h2 className="text-xl font-semibold text-zinc-900">
          {summary.open === 0 ? 'All listed checks passed' : `${summary.open} ${summary.open === 1 ? 'check needs' : 'checks need'} attention`}
        </h2>
        <p className="mt-1 text-sm text-zinc-600">
          {passed.length} of {summary.checks.length} passed in the environment shown.
        </p>
        {first && <a href={'#' + first.id} className="mt-3 inline-block text-sm font-semibold text-brand-primary-700 underline underline-offset-4">
          Review first open check · {first.title}
        </a>}
      </section>
      {open.length > 0 && <section aria-labelledby="open-checks" className="space-y-3">
        <h2 id="open-checks" className="text-xl font-semibold">Needs attention</h2>
        {open.map(check => <CheckCard key={check.id} check={check} />)}
      </section>}
      {passed.length > 0 && <section aria-labelledby="passed-checks" className="space-y-3">
        <h2 id="passed-checks" className="text-xl font-semibold">Passed checks</h2>
        {passed.map(check => <CheckCard key={check.id} check={check} />)}
      </section>}
      <div className="flex flex-wrap gap-2 print:hidden">
        <button className={buttonStyle} type="button" onClick={() => exportReport('csv')}><FileDown size={16} />Export CSV</button>
        <button className={buttonStyle} type="button" onClick={() => exportReport('json')}><Download size={16} />Export JSON</button>
        <button className={buttonStyle} type="button" onClick={() => window.print()}><Printer size={16} />Print / PDF</button>
      </div>
    </div>
  );
}
