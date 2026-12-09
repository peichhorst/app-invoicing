'use client';

import { RecordTable } from '@/components/lists/RecordTable';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  SearchOpportunityRecord,
  SearchOpportunitySortBy,
  SearchOpportunityStatus,
  SortOrder,
} from '@/types/search-opportunity';
import { formatSourceLabel } from '@/lib/format-source';
import { formatSearchOpportunityStatus } from '@/lib/format-search-opportunity-status';

const STATUS_OPTIONS: { value: SearchOpportunityStatus | ''; label: string }[] = [
  { value: '', label: 'All statuses' },
  { value: 'NEW', label: 'New' },
  { value: 'SAVED', label: 'Saved' },
  { value: 'REVIEWING', label: 'Reviewing' },
  { value: 'CONTACTED', label: 'Contacted' },
  { value: 'REPLIED', label: 'Replied' },
  { value: 'APPLIED', label: 'Applied' },
  { value: 'INTERVIEWING', label: 'Interviewing' },
  { value: 'WON', label: 'Won' },
  { value: 'LOST', label: 'Lost' },
  { value: 'IGNORED', label: 'Ignored' },
];

const SOURCE_OPTIONS = [
  { value: '', label: 'Listings and other leads' },
  { value: 'ClientWave Search', label: 'ClientWave Search' },
  { value: 'Website Audit', label: 'Website Audit' },
  { value: 'TheirStack Job', label: 'TheirStack Job' },
  { value: 'JSearch Job', label: 'JSearch Job' },
  { value: 'Reddit Post', label: 'Reddit Post' },
];

const REMOTE_OPTIONS = [
  { value: '', label: 'Any remote status' },
  { value: 'Remote', label: 'Remote' },
  { value: 'Hybrid', label: 'Hybrid' },
  { value: 'On-site', label: 'On-site' },
];

const SORT_OPTIONS: { value: SearchOpportunitySortBy; label: string }[] = [
  { value: 'lastSeenAt', label: 'Last seen' },
  { value: 'dateFound', label: 'Date found' },
  { value: 'datePosted', label: 'Date posted' },
  { value: 'score', label: 'Score' },
  { value: 'updatedAt', label: 'Updated at' },
];

const ACTION_STATUSES: { label: string; value: SearchOpportunityStatus }[] = [
  { label: 'Mark Contacted', value: 'CONTACTED' },
  { label: 'Mark Replied', value: 'REPLIED' },
  { label: 'Mark Applied', value: 'APPLIED' },
  { label: 'Mark Ignored', value: 'IGNORED' },
  { label: 'Mark Reviewing', value: 'REVIEWING' },
];

const formatDate = (value?: Date | string | null) => {
  if (!value) return '-';
  return new Date(value).toLocaleDateString();
};

const formatCompensation = (opportunity: SearchOpportunityRecord) => {
  if (opportunity.compensationText) return opportunity.compensationText;
  if (opportunity.compensationMin && opportunity.compensationMax) {
    return `$${opportunity.compensationMin.toLocaleString()}-$${opportunity.compensationMax.toLocaleString()}`;
  }
  if (opportunity.compensationMin) {
    return `$${opportunity.compensationMin.toLocaleString()}+`;
  }
  if (opportunity.compensationMax) {
    return `Up to $${opportunity.compensationMax.toLocaleString()}`;
  }
  return '-';
};

const formatStatusActionLabel = (status: SearchOpportunityStatus) => {
  const match = ACTION_STATUSES.find((action) => action.value === status);
  return match?.label ?? formatSearchOpportunityStatus(status);
};

type FilterState = {
  query: string;
  status: string;
  source: string;
  remoteStatus: string;
  scoreMin: string;
  scoreMax: string;
  datePostedAfter: string;
  datePostedBefore: string;
  dateFoundAfter: string;
  dateFoundBefore: string;
  sortBy: SearchOpportunitySortBy;
  sortOrder: SortOrder;
};

export const OpportunityExplorer = () => {
  const [filters, setFilters] = useState<FilterState>({
    query: '',
    status: '',
    source: '',
    remoteStatus: '',
    scoreMin: '',
    scoreMax: '',
    datePostedAfter: '',
    datePostedBefore: '',
    dateFoundAfter: '',
    dateFoundBefore: '',
    sortBy: 'lastSeenAt',
    sortOrder: 'desc',
  });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [opportunities, setOpportunities] = useState<SearchOpportunityRecord[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingIds, setDeletingIds] = useState<string[]>([]);

  const buildQueryParams = useMemo(() => {
    const params = new URLSearchParams();
    if (filters.query.trim()) {
      params.set('query', filters.query.trim());
    }
    if (filters.status) {
      params.set('status', filters.status);
    }
    if (filters.source) {
      params.set('source', filters.source);
    } else {
      params.set('excludeWebsiteAudits', 'true');
    }
    if (filters.remoteStatus) {
      params.set('remoteStatus', filters.remoteStatus);
    }
    if (filters.scoreMin) {
      params.set('scoreMin', filters.scoreMin);
    }
    if (filters.scoreMax) {
      params.set('scoreMax', filters.scoreMax);
    }
    if (filters.datePostedAfter) params.set('datePostedAfter', filters.datePostedAfter);
    if (filters.datePostedBefore) params.set('datePostedBefore', filters.datePostedBefore);
    if (filters.dateFoundAfter) params.set('dateFoundAfter', filters.dateFoundAfter);
    if (filters.dateFoundBefore) params.set('dateFoundBefore', filters.dateFoundBefore);
    params.set('sortBy', filters.sortBy);
    params.set('sortOrder', filters.sortOrder);
    params.set('page', String(page));
    params.set('limit', String(limit));
    return params;
  }, [filters, page, limit]);

  const fetchOpportunities = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const url = `/api/search-opportunities?${buildQueryParams.toString()}`;
      const response = await fetch(url, {
        cache: 'no-store',
      });
      if (!response.ok) {
        throw new Error('Unable to load opportunities');
      }
      const payload = await response.json();
      setOpportunities(payload.items ?? []);
      setTotalPages(payload.totalPages ?? 1);
      setTotalCount(payload.totalCount ?? 0);
    } catch (err) {
      console.error('Opportunity fetch error', err);
      setError('Unable to load opportunities at the moment');
    } finally {
      setLoading(false);
    }
  }, [buildQueryParams]);

  useEffect(() => {
    void fetchOpportunities();
  }, [fetchOpportunities]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleCreated = () => {
      void fetchOpportunities();
    };
    window.addEventListener('search-opportunity-created', handleCreated);
    return () => {
      window.removeEventListener('search-opportunity-created', handleCreated);
    };
  }, [fetchOpportunities]);

  const updateStatus = useCallback(
    async (id: string, status: SearchOpportunityStatus) => {
      try {
        const response = await fetch(`/api/search-opportunities/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status }),
        });
        if (!response.ok) throw new Error('Unable to update status');
        await fetchOpportunities();
      } catch (err) {
        console.error('Status update failed', err);
        window.alert('Unable to update status');
      }
    },
    [fetchOpportunities]
  );

  const addNote = useCallback(
    async (id: string) => {
      const note = window.prompt('Add a quick note');
      if (!note) return;
      try {
        const response = await fetch(`/api/search-opportunities/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ notes: note }),
        });
        if (!response.ok) throw new Error('Failed to add note');
        await fetchOpportunities();
      } catch (err) {
        console.error('Add note failed', err);
        window.alert('Unable to add note');
      }
    },
    [fetchOpportunities]
  );

  const deleteOpportunity = useCallback(
    async (id: string, title: string) => {
      if (deletingIds.includes(id)) return;
      const confirmed = window.confirm(`Delete "${title}" from saved opportunities?`);
      if (!confirmed) return;

      setDeletingIds((prev) => [...prev, id]);
      setOpportunities((prev) => prev.filter((opportunity) => opportunity.id !== id));
      setTotalCount((prev) => Math.max(prev - 1, 0));

      try {
        const response = await fetch(`/api/search-opportunities/${id}`, {
          method: 'DELETE',
        });
        if (!response.ok) {
          const text = await response.text();
          throw new Error(text || 'Failed to delete opportunity');
        }
        await fetchOpportunities();
      } catch (err) {
        console.error('Delete opportunity failed', err);
        await fetchOpportunities();
        window.alert('Unable to delete opportunity');
      } finally {
        setDeletingIds((prev) => prev.filter((currentId) => currentId !== id));
      }
    },
    [deletingIds, fetchOpportunities]
  );

  const handleFilterChange = (key: keyof FilterState, value: string) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
    }));
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-500">Status</label>
          <select
            value={filters.status}
            onChange={(event) => handleFilterChange('status', event.target.value)}
            className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-500">Source</label>
          <select
            value={filters.source}
            onChange={(event) => handleFilterChange('source', event.target.value)}
            className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm"
          >
            {SOURCE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-500">Remote / On-site</label>
          <select
            value={filters.remoteStatus}
            onChange={(event) => handleFilterChange('remoteStatus', event.target.value)}
            className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm"
          >
            {REMOTE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-4">
        <input
          type="text"
          placeholder="Search query"
          value={filters.query}
          onChange={(event) => handleFilterChange('query', event.target.value)}
          className="rounded-lg border border-zinc-200 px-3 py-2 text-sm"
        />
        <input
          type="number"
          placeholder="Score min"
          value={filters.scoreMin}
          onChange={(event) => handleFilterChange('scoreMin', event.target.value)}
          className="rounded-lg border border-zinc-200 px-3 py-2 text-sm"
          min={0}
        />
        <input
          type="number"
          placeholder="Score max"
          value={filters.scoreMax}
          onChange={(event) => handleFilterChange('scoreMax', event.target.value)}
          className="rounded-lg border border-zinc-200 px-3 py-2 text-sm"
          min={0}
        />
        <div className="flex gap-2">
          <select
            value={filters.sortBy}
            onChange={(event) => handleFilterChange('sortBy', event.target.value)}
            className="flex-1 rounded-lg border border-zinc-200 px-3 py-2 text-sm"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                Sort by {option.label}
              </option>
            ))}
          </select>
          <select
            value={filters.sortOrder}
            onChange={(event) => handleFilterChange('sortOrder', event.target.value)}
            className="w-28 rounded-lg border border-zinc-200 px-3 py-2 text-sm"
          >
            <option value="desc">Desc</option>
            <option value="asc">Asc</option>
          </select>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-4">
        <input
          type="date"
          value={filters.datePostedAfter}
          onChange={(event) => handleFilterChange('datePostedAfter', event.target.value)}
          className="rounded-lg border border-zinc-200 px-3 py-2 text-sm"
          placeholder="Posted after"
        />
        <input
          type="date"
          value={filters.datePostedBefore}
          onChange={(event) => handleFilterChange('datePostedBefore', event.target.value)}
          className="rounded-lg border border-zinc-200 px-3 py-2 text-sm"
          placeholder="Posted before"
        />
        <input
          type="date"
          value={filters.dateFoundAfter}
          onChange={(event) => handleFilterChange('dateFoundAfter', event.target.value)}
          className="rounded-lg border border-zinc-200 px-3 py-2 text-sm"
          placeholder="Found after"
        />
        <input
          type="date"
          value={filters.dateFoundBefore}
          onChange={(event) => handleFilterChange('dateFoundBefore', event.target.value)}
          className="rounded-lg border border-zinc-200 px-3 py-2 text-sm"
          placeholder="Found before"
        />
      </div>
      <div className="rounded-lg border border-zinc-200 bg-white shadow-sm overflow-hidden">
        <div className="min-w-0">
          <RecordTable columns={['Opportunity','Status','Details','Actions']} optional={[]} className="w-full divide-y divide-zinc-200">
            <thead className="bg-zinc-50 text-xs uppercase tracking-[0.2em] text-zinc-500">
              <tr>
                <th className="px-4 py-3">Opportunity</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Details</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 bg-white">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-sm text-zinc-500">
                    Loading opportunities...
                  </td>
                </tr>
              ) : opportunities.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-sm text-zinc-500">
                    {error ?? 'No opportunities saved yet.'}
                  </td>
                </tr>
              ) : (
                opportunities.map((opportunity) => (
                  <tr key={opportunity.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-3 align-top">
                      <div className="min-w-[18rem] space-y-2">
                        <div className="font-semibold text-zinc-900">{opportunity.title}</div>
                        <div className="text-xs text-zinc-500">
                          <span className="font-medium text-zinc-700">{opportunity.companyName ?? 'Unknown'}</span>
                          {' · '}
                          {opportunity.location ?? 'Location unknown'}
                          {' · '}
                          {opportunity.remoteStatus ?? 'Remote status unavailable'}
                        </div>
                        {opportunity.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {opportunity.tags.slice(0, 4).map((tag) => (
                              <span
                                key={`${opportunity.id}-${tag}`}
                                className="rounded-full border border-zinc-200 px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-zinc-500"
                              >
                                {tag}
                              </span>
                            ))}
                            {opportunity.tags.length > 4 && (
                              <span className="rounded-full border border-zinc-200 px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-zinc-500">
                                +{opportunity.tags.length - 4}
                              </span>
                            )}
                          </div>
                        )}
                        {opportunity.notes ? (
                          <p className="text-xs text-zinc-500 line-clamp-2">{opportunity.notes}</p>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <div className="min-w-[9rem] space-y-3">
                        <span className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-2 py-1 text-[0.6rem] font-semibold tracking-[0.3em] text-zinc-500 uppercase">
                          {formatSearchOpportunityStatus(opportunity.status)}
                        </span>
                        <select
                          defaultValue=""
                          onChange={(event) => {
                            if (!event.target.value) return;
                            void updateStatus(opportunity.id, event.target.value as SearchOpportunityStatus);
                            event.target.value = '';
                          }}
                          className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs font-semibold uppercase tracking-[0.15em] text-zinc-700"
                        >
                          <option value="">Update status</option>
                          {ACTION_STATUSES.map((action) => (
                            <option key={action.value} value={action.value}>
                              {formatStatusActionLabel(action.value)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <div className="grid min-w-[13rem] gap-2 text-xs text-zinc-500">
                        <div>
                          <span className="font-semibold uppercase tracking-[0.15em] text-zinc-400">Source</span>
                          <div className="mt-1 text-sm text-zinc-900">{formatSourceLabel(opportunity.source)}</div>
                        </div>
                        <div>
                          <span className="font-semibold uppercase tracking-[0.15em] text-zinc-400">Compensation</span>
                          <div className="mt-1 text-sm text-zinc-900">{formatCompensation(opportunity)}</div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <span className="font-semibold uppercase tracking-[0.15em] text-zinc-400">Score</span>
                            <div className="mt-1 text-sm text-zinc-900">{opportunity.score?.toFixed(2) ?? '-'}</div>
                          </div>
                          <div>
                            <span className="font-semibold uppercase tracking-[0.15em] text-zinc-400">Found</span>
                            <div className="mt-1 text-sm text-zinc-900">{formatDate(opportunity.dateFound)}</div>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <div className="flex min-w-[14rem] flex-wrap items-center gap-2">
                        <button
                          onClick={() => addNote(opportunity.id)}
                          className="rounded-full border border-amber-200 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-amber-700 hover:bg-amber-50"
                        >
                          Add Note
                        </button>
                        <a
                          href={opportunity.url ?? '#'}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-full border border-zinc-200 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-brand-primary-600 hover:bg-brand-primary-50"
                        >
                          Open Source
                        </a>
                        <Link
                          href={`/dashboard/opportunities/${opportunity.id}`}
                          className="rounded-full border border-zinc-200 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-700 hover:bg-zinc-50"
                        >
                          View Detail
                        </Link>
                        <button
                          type="button"
                          disabled={deletingIds.includes(opportunity.id)}
                          onClick={() => deleteOpportunity(opportunity.id, opportunity.title)}
                          className="rounded-full border border-rose-200 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {deletingIds.includes(opportunity.id) ? 'Deleting...' : 'Delete'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </RecordTable>
        </div>
      </div>
      <div className="flex items-center justify-between text-xs text-zinc-500">
        <span>
          <label>Rows per page <select value={limit} onChange={event => { setLimit(Number(event.target.value)); setPage(1); }}>
            {[25, 50, 100].map(size => <option key={size}>{size}</option>)}
          </select></label>{' '}
          Showing page {page} of {totalPages} · {totalCount} total results
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
            className="rounded-lg border border-zinc-300 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] disabled:opacity-40"
          >
            Prev
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((prev) => Math.min(prev + 1, totalPages))}
            className="rounded-lg border border-zinc-300 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
};
