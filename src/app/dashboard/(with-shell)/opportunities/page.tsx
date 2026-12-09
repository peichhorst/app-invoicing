import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import EchoThreadSearch from '@/components/EchoThreadSearch';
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
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-zinc-900">Opportunities</h1>
          <p className="text-sm text-zinc-500">Discover and track job listings, contract gigs, and other leads.</p>
        </div>
        <Link href="/dashboard/opportunities/website-audits"
          className="rounded-xl border border-brand-primary-200 bg-white px-4 py-2 text-sm font-semibold text-brand-primary-700 hover:bg-brand-primary-50">
          Website Audits
        </Link>
      </div>
      <div id="discover" className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
        <EchoThreadSearch variant="embedded" autoFocus={autoFocusSearch} />
      </div>
      <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex flex-col gap-1">
          <h2 className="text-xl font-semibold text-zinc-900">Saved Opportunities</h2>
          <p className="text-sm text-zinc-500">
            Review saved job listings, contract gigs, and other opportunities you want to track.
          </p>
        </div>
        <OpportunityExplorer />
      </div>
    </div>
  );
}
