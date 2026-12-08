import type { WebsiteSearchCampaignStats, WebsiteSearchCampaignStatus } from '@/types/website-search';

export const ACTIVE_WEBSITE_SEARCH_CAMPAIGN_STATUSES: WebsiteSearchCampaignStatus[] = [
  'QUEUED',
  'DISCOVERING',
  'AUDITING',
];

export function canStartWebsiteSearchCampaign(status: WebsiteSearchCampaignStatus) {
  return !ACTIVE_WEBSITE_SEARCH_CAMPAIGN_STATUSES.includes(status);
}

export function canCancelWebsiteSearchCampaign(status: WebsiteSearchCampaignStatus) {
  return status === 'QUEUED' || status === 'DISCOVERING' || status === 'AUDITING';
}

export function createEmptyWebsiteSearchCampaignStats(): WebsiteSearchCampaignStats {
  return {
    totalCandidates: 0,
    discoveredCount: 0,
    rejectedCount: 0,
    queuedCount: 0,
    auditsCompleted: 0,
    auditsFailed: 0,
    qualifiedCount: 0,
  };
}
