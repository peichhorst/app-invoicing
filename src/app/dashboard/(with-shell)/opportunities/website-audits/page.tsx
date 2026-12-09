import Link from 'next/link';
import { redirect } from 'next/navigation';
import ManualWebsiteAuditEntry from '@/components/opportunities/ManualWebsiteAuditEntry';
import { getCurrentUser } from '@/lib/auth';
import { formatSearchOpportunityStatus } from '@/lib/format-search-opportunity-status';
import { WEBSITE_AUDIT_SOURCE, readWebsiteAuditReport } from '@/lib/website-audit-report';
import { SearchOpportunityService } from '@/services/SearchOpportunityService';

export const dynamic = 'force-dynamic';

const listPath = '/dashboard/opportunities/website-audits';

export default async function WebsiteAuditsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await getCurrentUser();
  if (!user?.companyId) redirect('/dashboard');

  const requestedPage = Number((await searchParams).page);
  const page = Number.isSafeInteger(requestedPage) ? Math.max(1, requestedPage) : 1;
  const { items, totalPages } = await SearchOpportunityService.search(user.companyId, { source: [WEBSITE_AUDIT_SOURCE], page });
  if (page > totalPages) redirect(listPath + '?page=' + totalPages);

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <header className="space-y-2">
        <Link href="/dashboard/opportunities" className="text-sm font-medium text-brand-primary-700 hover:underline">Back to Opportunities</Link>
        <h1 className="text-3xl font-bold text-zinc-900">Website Audits</h1>
      </header>
      <ManualWebsiteAuditEntry />
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-zinc-900">Saved audits</h2>
        {items.length ? (
          <ul className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 bg-white">
            {items.map((audit) => {
              const report = readWebsiteAuditReport(audit.rawPayload);
              return (
                <li key={audit.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
                  <div className="min-w-0 space-y-1">
                    <Link href={'/dashboard/opportunities/' + audit.id} className="font-semibold text-brand-primary-700 [overflow-wrap:anywhere] hover:underline">
                      {audit.companyName || audit.title}
                    </Link>
                    {report?.findings[0] && <p className="text-sm text-zinc-600">{report.findings[0].title}</p>}
                    <p className="text-xs text-zinc-500">
                      {formatSearchOpportunityStatus(audit.status)} &middot; {new Date(report?.checkedAt ?? audit.dateFound ?? audit.createdAt).toLocaleDateString('en-US')}
                    </p>
                  </div>
                  {typeof audit.score === 'number' && <span className="text-sm font-semibold text-zinc-700">{audit.score}/100</span>}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="rounded-2xl border border-dashed border-zinc-200 bg-white p-4 text-sm text-zinc-600">
            No saved audits yet. Enter a website above to run your first audit.
          </p>
        )}
        {totalPages > 1 && (
          <nav aria-label="Saved audit pages" className="flex flex-wrap items-center gap-4 text-sm">
            {page > 1 && <Link className="text-brand-primary-700 hover:underline" href={listPath + '?page=' + (page - 1)}>Previous</Link>}
            <span className="text-zinc-600">Page {page} of {totalPages}</span>
            {page < totalPages && <Link className="text-brand-primary-700 hover:underline" href={listPath + '?page=' + (page + 1)}>Next</Link>}
          </nav>
        )}
      </section>
    </div>
  );
}
