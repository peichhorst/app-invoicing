import Link from 'next/link';
import { formatSearchOpportunityStatus } from '@/lib/format-search-opportunity-status';
import { readWebsiteAuditReport, type WebsiteAuditFinding } from '@/lib/website-audit-report';
import type { SearchOpportunityRecord } from '@/types/search-opportunity';

function Finding({ finding }: { finding: WebsiteAuditFinding }) {
  return (
    <li className="space-y-3 rounded-xl border border-zinc-200 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold text-zinc-900">{finding.title}</h3>
        <span className="text-xs font-medium capitalize text-zinc-600">{finding.severity} priority</span>
      </div>
      <dl className="space-y-2 text-sm text-zinc-700">
        <div><dt className="font-semibold">What we found</dt><dd>{finding.evidence}</dd></div>
        <div><dt className="font-semibold">Why it matters</dt><dd>{finding.impact}</dd></div>
        <div><dt className="font-semibold">What you could offer</dt><dd>{finding.recommendation}</dd></div>
      </dl>
    </li>
  );
}

/** Render saved audit evidence and scope. Legacy audits retain their original notes. */
export function WebsiteAuditReport({ audit }: { audit: SearchOpportunityRecord }) {
  const report = readWebsiteAuditReport(audit.rawPayload);
  const findings = report?.findings ?? [];
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <header className="space-y-2">
        <Link href="/dashboard/opportunities/website-audits" className="text-sm font-medium text-brand-primary-700 hover:underline">
          Back to Website Audits
        </Link>
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="min-w-0 text-3xl font-bold text-zinc-900 [overflow-wrap:anywhere]">{audit.companyName ?? audit.title}</h1>
          {typeof audit.score === 'number' && <p className="text-sm font-semibold text-zinc-700">Audit score {audit.score}/100</p>}
        </div>
        <p className="text-sm text-zinc-600">{formatSearchOpportunityStatus(audit.status)}</p>
        {(report?.summary || audit.description) && <p className="text-sm text-zinc-600">{report?.summary || audit.description}</p>}
      </header>

      {report ? (
        <>
          <section className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5">
            <div className="space-y-1 text-sm text-zinc-600">
              <p>Page inspected{' '}
                <a href={report.finalUrl} target="_blank" rel="noreferrer" className="text-brand-primary-700 underline [overflow-wrap:anywhere]">{report.finalUrl}</a>
              </p>
              <p>Checked <time dateTime={report.checkedAt}>{new Date(report.checkedAt).toLocaleDateString('en-US')}</time></p>
            </div>
            <h2 className="text-lg font-semibold text-zinc-900">Top findings</h2>
            {findings.length ? (
              <ul className="space-y-3">{findings.slice(0, 3).map(finding => <Finding key={finding.key} finding={finding} />)}</ul>
            ) : (
              <p className="text-sm text-zinc-600">The HTML checks found no issues on this page.</p>
            )}
            {findings.length > 3 && (
              <details>
                <summary className="cursor-pointer text-sm font-medium text-brand-primary-700">More findings ({findings.length - 3})</summary>
                <ul className="mt-3 space-y-3">{findings.slice(3).map(finding => <Finding key={finding.key} finding={finding} />)}</ul>
              </details>
            )}
          </section>
          {report.strengths.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-lg font-semibold text-zinc-900">What is already working</h2>
              <ul className="list-disc space-y-1 pl-5 text-sm text-zinc-700">
                {report.strengths.map(strength => <li key={strength}>{strength}</li>)}
              </ul>
            </section>
          )}
          <section className="space-y-1 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
            <h2 className="font-semibold text-zinc-900">What this audit could not verify</h2>
            <p className="text-sm text-zinc-600">
              This audit reads the HTML of one page. Review the site in a browser to verify the mobile layout, menus, and forms. Other pages may contain information or links that this check missed.
            </p>
          </section>
        </>
      ) : (
        <p className="rounded-xl border border-zinc-200 bg-white p-4 text-sm text-zinc-600">
          Run this audit again for evidence and suggested fixes. The original notes are below when available.
        </p>
      )}

      {audit.notes && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-zinc-900">Notes</h2>
          <p className="whitespace-pre-line text-sm text-zinc-700">{audit.notes}</p>
        </section>
      )}
    </div>
  );
}
