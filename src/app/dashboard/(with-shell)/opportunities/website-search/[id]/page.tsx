import { PagedBody } from '@/components/lists/PagedBody';
import { RecordTable } from '@/components/lists/RecordTable';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import {
  formatWebsiteCandidateStatus,
  formatWebsiteSearchCampaignStatus,
} from '@/lib/format-website-search-status';
import WebsiteSearchCampaignStatusButtons from '@/components/website-search/WebsiteSearchCampaignStatusButtons';
import { WebsiteSearchCampaignService } from '@/services/WebsiteSearchCampaignService';

export const dynamic = 'force-dynamic';

export default async function WebsiteSearchCampaignDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user?.companyId) {
    redirect('/');
  }

  const { id } = await params;
  const [campaign, candidates] = await Promise.all([
    WebsiteSearchCampaignService.getById(id, user.companyId),
    WebsiteSearchCampaignService.listCandidates(id, user.companyId),
  ]);

  if (!campaign) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-2">
          <Link
            href="/dashboard/opportunities/website-search"
            className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500"
          >
            Back to website search campaigns
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-zinc-900">{campaign.name}</h1>
            <p className="text-sm text-zinc-500">
              {campaign.industry}
              {campaign.location ? ` · ${campaign.location}` : ''}
            </p>
          </div>
        </div>
        <WebsiteSearchCampaignStatusButtons campaignId={campaign.id} status={campaign.status} />
      </div>

      <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.25em] text-zinc-500">
            {formatWebsiteSearchCampaignStatus(campaign.status)}
          </span>
          <span className="rounded-full border border-zinc-200 px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.25em] text-zinc-500">
            Max {campaign.maxDomains}
          </span>
          <span className="rounded-full border border-zinc-200 px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.25em] text-zinc-500">
            {campaign.discoveryProvider}
          </span>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-zinc-200 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">Keywords</p>
            <p className="mt-2 text-sm text-zinc-700">
              {campaign.keywords.length ? campaign.keywords.join(', ') : 'No extra keywords'}
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-200 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">Last Run</p>
            <p className="mt-2 text-sm text-zinc-700">
              {campaign.lastRunAt ? new Date(campaign.lastRunAt).toLocaleString() : 'Not started'}
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-200 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">Started</p>
            <p className="mt-2 text-sm text-zinc-700">
              {campaign.startedAt ? new Date(campaign.startedAt).toLocaleString() : 'Not started'}
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-200 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">Completed</p>
            <p className="mt-2 text-sm text-zinc-700">
              {campaign.completedAt ? new Date(campaign.completedAt).toLocaleString() : 'Not completed'}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm">
          <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">Domains Discovered</p>
          <p className="mt-2 text-2xl font-semibold text-zinc-900">{campaign.stats.discoveredCount}</p>
        </div>
        <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm">
          <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">Domains Rejected</p>
          <p className="mt-2 text-2xl font-semibold text-zinc-900">{campaign.stats.rejectedCount}</p>
        </div>
        <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm">
          <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">Queued</p>
          <p className="mt-2 text-2xl font-semibold text-zinc-900">{campaign.stats.queuedCount}</p>
        </div>
        <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm">
          <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">Audits Completed</p>
          <p className="mt-2 text-2xl font-semibold text-zinc-900">{campaign.stats.auditsCompleted}</p>
        </div>
        <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm">
          <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">Audits Failed</p>
          <p className="mt-2 text-2xl font-semibold text-zinc-900">{campaign.stats.auditsFailed}</p>
        </div>
        <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm">
          <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">Qualified</p>
          <p className="mt-2 text-2xl font-semibold text-zinc-900">{campaign.stats.qualifiedCount}</p>
        </div>
      </div>

      <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="mb-4 space-y-1">
          <h2 className="text-xl font-semibold text-zinc-900">Candidates</h2>
          <p className="text-sm text-zinc-500">
            Phase 2 does not run discovery yet, but the candidate table and statuses are ready for the next stage.
          </p>
        </div>

        {candidates.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-zinc-500">
            No candidates saved yet. Starting the campaign currently marks it queued only; discovery wiring lands in Phase 3.
          </p>
        ) : (
          <div className="min-w-0">
            <RecordTable columns={['Business','Domain','Validation','Top Reason']} optional={[]} className="w-full divide-y divide-zinc-200">
              <thead className="bg-zinc-50 text-xs uppercase tracking-[0.2em] text-zinc-500">
                <tr>
                  <th className="px-4 py-3">Business</th>
                  <th className="px-4 py-3">Domain</th>
                  <th className="px-4 py-3">Validation</th>
                  <th className="px-4 py-3">Top Reason</th>
                </tr>
              </thead>
              <PagedBody className="divide-y divide-zinc-100 bg-white">
                {candidates.map((candidate) => (
                  <tr key={candidate.id}>
                    <td className="px-4 py-3 text-zinc-900">{candidate.businessName ?? 'Unknown'}</td>
                    <td className="px-4 py-3 text-zinc-900">{candidate.normalizedDomain}</td>
                    <td className="px-4 py-3 text-zinc-900">{formatWebsiteCandidateStatus(candidate.status)}</td>
                    <td className="px-4 py-3 text-zinc-600">{candidate.validationReason ?? '-'}</td>
                  </tr>
                ))}
              </PagedBody>
            </RecordTable>
          </div>
        )}
      </div>
    </div>
  );
}
