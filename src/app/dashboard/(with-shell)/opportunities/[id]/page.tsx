import { WebsiteAuditReport } from '@/components/opportunities/WebsiteAuditReport';
import { WEBSITE_AUDIT_SOURCE } from '@/lib/website-audit-report';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { formatSearchOpportunityStatus } from '@/lib/format-search-opportunity-status';
import { formatSourceLabel } from '@/lib/format-source';
import { SearchOpportunityService } from '@/services/SearchOpportunityService';

export const dynamic = 'force-dynamic';

export default async function OpportunityDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user?.companyId) {
    redirect('/');
  }

  const { id } = await params;
  const opportunity = await SearchOpportunityService.getById(id, user.companyId);
  if (!opportunity) {
    notFound();
  }
  if (opportunity.source === WEBSITE_AUDIT_SOURCE) return <WebsiteAuditReport audit={opportunity} />;

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900">{opportunity.title}</h1>
          <p className="text-sm text-zinc-500">{opportunity.companyName ?? 'Company not provided'}</p>
        </div>
        <Link
          href="/dashboard/opportunities"
          className="rounded-full border border-zinc-200 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-600"
        >
          Back to opportunities
        </Link>
      </div>

      <div className="grid gap-4 rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="grid grid-cols-2 gap-4 text-sm text-zinc-600">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-zinc-400">Status</p>
            <p className="text-base text-zinc-900">{formatSearchOpportunityStatus(opportunity.status)}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-zinc-400">Source</p>
            <p className="text-base text-zinc-900">{formatSourceLabel(opportunity.source)}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-zinc-400">Location</p>
            <p className="text-base text-zinc-900">{opportunity.location ?? 'Unknown'}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-zinc-400">Remote Status</p>
            <p className="text-base text-zinc-900">{opportunity.remoteStatus ?? '—'}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-zinc-400">Compensation</p>
            <p className="text-base text-zinc-900">
              {opportunity.compensationText ?? 'Not provided'}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-zinc-400">Score</p>
            <p className="text-base text-zinc-900">
              {opportunity.score !== null && opportunity.score !== undefined
                ? opportunity.score.toFixed(2)
                : '—'}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 text-sm text-zinc-600">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-zinc-400">Date Found</p>
            <p className="text-base text-zinc-900">
              {opportunity.dateFound ? new Date(opportunity.dateFound).toLocaleDateString() : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-zinc-400">Date Posted</p>
            <p className="text-base text-zinc-900">
              {opportunity.datePosted ? new Date(opportunity.datePosted).toLocaleDateString() : '—'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {opportunity.tags.map((tag) => (
            <span
              key={`${opportunity.id}-${tag}`}
              className="rounded-full border border-zinc-200 px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.3em] text-zinc-500"
            >
              {tag}
            </span>
          ))}
        </div>
        <div className="space-y-4 text-sm text-zinc-700">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-zinc-400">Description</p>
            <p className="whitespace-pre-line">{opportunity.description ?? 'No description copied.'}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-zinc-400">Notes</p>
            <p className="whitespace-pre-line">{opportunity.notes ?? 'No notes yet.'}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          {opportunity.url && (
            <a
              href={opportunity.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center rounded-full border border-brand-primary-200 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-brand-primary-600 transition hover:bg-brand-primary-50"
            >
              Open Source Listing
            </a>
          )}
          {opportunity.compensationMin !== null &&
            opportunity.compensationMax !== null && (
              <p className="text-xs text-zinc-500">
                Compensation range maintained for reference.
              </p>
            )}
        </div>
      </div>
    </div>
  );
}
