import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import EchoThreadSearch from '@/components/EchoThreadSearch';
import ManualWebsiteAuditEntry from '@/components/opportunities/ManualWebsiteAuditEntry';
import { OpportunityExplorer } from '@/components/opportunities/OpportunityExplorer';

export const dynamic = 'force-dynamic';

type OpportunitiesPageProps = {
  searchParams?: Promise<{ mode?: string | string[] }>;
};

export default async function OpportunitiesPage({ searchParams }: OpportunitiesPageProps) {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/');
  }
  const params = (await searchParams) ?? {};
  const mode = Array.isArray(params.mode) ? params.mode[0] : params.mode;
  const autoFocusSearch = mode === 'search';

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-zinc-900">Opportunities</h1>
        <p className="text-sm text-zinc-500">
          Discover opportunities with ClientWave Search, add manual website-audit targets, manage website search campaigns, and track the best leads through your pipeline in one place.
        </p>
      </div>
      <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold text-zinc-900">Automated Website Search</h2>
            <p className="text-sm text-zinc-500">
              Set up website search campaigns now. Discovery, validation, and queued audits are phased in on top of this control plane.
            </p>
          </div>
          <Link
            href="/dashboard/opportunities/website-search"
            className="inline-flex items-center justify-center rounded-2xl bg-brand-primary-600 px-5 py-3 text-sm font-semibold text-[var(--color-brand-contrast)] shadow-sm transition hover:bg-brand-primary-700"
          >
            Open Campaigns
          </Link>
        </div>
      </div>
      <ManualWebsiteAuditEntry />
      <div id="discover" className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
        <EchoThreadSearch variant="embedded" autoFocus={autoFocusSearch} />
      </div>
      <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex flex-col gap-1">
          <h2 className="text-xl font-semibold text-zinc-900">Saved Opportunities</h2>
          <p className="text-sm text-zinc-500">
            Review saved job listings, website audits, contract gigs, and other opportunities you want to track.
          </p>
        </div>
        <OpportunityExplorer />
      </div>
    </div>
  );
}
