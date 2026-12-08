'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  canCancelWebsiteSearchCampaign,
  canStartWebsiteSearchCampaign,
} from '@/lib/websites/campaign-status';
import type { WebsiteSearchCampaignStatus } from '@/types/website-search';

type Props = {
  campaignId: string;
  status: WebsiteSearchCampaignStatus;
};

export default function WebsiteSearchCampaignStatusButtons({ campaignId, status }: Props) {
  const router = useRouter();
  const [loadingAction, setLoadingAction] = useState<'start' | 'cancel' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async (action: 'start' | 'cancel') => {
    setLoadingAction(action);
    setError(null);

    try {
      const response = await fetch(`/api/website-search-campaigns/${campaignId}/${action}`, {
        method: 'POST',
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error || `Unable to ${action} campaign.`);
      }
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : `Unable to ${action} campaign.`);
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap gap-2">
        {canStartWebsiteSearchCampaign(status) ? (
          <button
            type="button"
            onClick={() => void submit('start')}
            disabled={loadingAction !== null}
            className="rounded-full bg-brand-primary-600 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--color-brand-contrast)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loadingAction === 'start' ? 'Starting...' : 'Start Campaign'}
          </button>
        ) : null}
        {canCancelWebsiteSearchCampaign(status) ? (
          <button
            type="button"
            onClick={() => void submit('cancel')}
            disabled={loadingAction !== null}
            className="rounded-full border border-rose-200 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loadingAction === 'cancel' ? 'Cancelling...' : 'Cancel Campaign'}
          </button>
        ) : null}
      </div>
      {error ? <p className="text-sm text-rose-600">{error}</p> : null}
    </div>
  );
}
