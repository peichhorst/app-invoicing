import { queryWindow, type ListQuery } from '@/lib/list-pagination';
import { QueryPagination } from '@/components/lists/ListPagination';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { formatWebsiteSearchCampaignStatus } from '@/lib/format-website-search-status';
import WebsiteSearchCampaignCreateForm from '@/components/website-search/WebsiteSearchCampaignCreateForm';
import WebsiteSearchCampaignStatusButtons from '@/components/website-search/WebsiteSearchCampaignStatusButtons';
import { WebsiteSearchCampaignService } from '@/services/WebsiteSearchCampaignService';

export const dynamic = 'force-dynamic';

export default async function WebsiteSearchCampaignsPage({ searchParams }: { searchParams?: Promise<ListQuery> }) {
  const user = await getCurrentUser();
  if (!user?.companyId) {
    redirect('/');
  }

  const campaigns = await WebsiteSearchCampaignService.list(user.companyId);

  const range = queryWindow(campaigns.length, await searchParams);
  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <div className="flex flex-col gap-2">
        <Link
          href="/dashboard/opportunities/website-audits"
          className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500"
        >
          Back to Website Audits
        </Link>
        <h1 className="text-3xl font-bold text-zinc-900">Website Search Campaigns</h1>
        <p className="text-sm text-zinc-500">
          Create campaign records, set search scope, and control run status now. Automated discovery and auditing connect in the next phase.
        </p>
      </div>

      <WebsiteSearchCampaignCreateForm />

      <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="mb-4 space-y-1">
          <h2 className="text-xl font-semibold text-zinc-900">Campaigns</h2>
          <p className="text-sm text-zinc-500">
            This screen tracks the pipeline control plane even before discovery jobs are wired in.
          </p>
        </div>

        {campaigns.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-zinc-500">
            No website search campaigns yet.
          </p>
        ) : (
          <div className="space-y-4">
            {campaigns.slice(range.start, range.end).map((campaign) => (
              <div key={campaign.id} className="rounded-3xl border border-zinc-200 p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-3">
                    <div>
                      <Link href={`/dashboard/opportunities/website-search/${campaign.id}`} className="text-xl font-semibold text-zinc-900 hover:underline">
                        {campaign.name}
                      </Link>
                      <p className="text-sm text-zinc-500">
                        {campaign.industry}
                        {campaign.location ? ` · ${campaign.location}` : ''}
                      </p>
                    </div>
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
                    <div className="grid gap-3 text-sm text-zinc-600 sm:grid-cols-3 xl:grid-cols-7">
                      <div><span className="block text-xs uppercase tracking-[0.2em] text-zinc-400">Discovered</span>{campaign.stats.discoveredCount}</div>
                      <div><span className="block text-xs uppercase tracking-[0.2em] text-zinc-400">Rejected</span>{campaign.stats.rejectedCount}</div>
                      <div><span className="block text-xs uppercase tracking-[0.2em] text-zinc-400">Queued</span>{campaign.stats.queuedCount}</div>
                      <div><span className="block text-xs uppercase tracking-[0.2em] text-zinc-400">Audits Done</span>{campaign.stats.auditsCompleted}</div>
                      <div><span className="block text-xs uppercase tracking-[0.2em] text-zinc-400">Audits Failed</span>{campaign.stats.auditsFailed}</div>
                      <div><span className="block text-xs uppercase tracking-[0.2em] text-zinc-400">Qualified</span>{campaign.stats.qualifiedCount}</div>
                      <div><span className="block text-xs uppercase tracking-[0.2em] text-zinc-400">Updated</span>{new Date(campaign.updatedAt).toLocaleDateString()}</div>
                    </div>
                  </div>
                  <WebsiteSearchCampaignStatusButtons campaignId={campaign.id} status={campaign.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    <QueryPagination range={range} />
    </div>
  );
}
