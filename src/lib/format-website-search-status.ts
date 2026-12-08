import type { WebsiteCandidateStatus, WebsiteSearchCampaignStatus } from '@/types/website-search';

const CAMPAIGN_STATUS_LABELS: Record<WebsiteSearchCampaignStatus, string> = {
  DRAFT: 'Draft',
  QUEUED: 'Queued',
  DISCOVERING: 'Discovering',
  AUDITING: 'Auditing',
  COMPLETED: 'Completed',
  FAILED: 'Failed',
  CANCELLED: 'Cancelled',
};

const CANDIDATE_STATUS_LABELS: Record<WebsiteCandidateStatus, string> = {
  DISCOVERED: 'Discovered',
  VALIDATING: 'Validating',
  VALID: 'Valid',
  INVALID: 'Invalid',
  DUPLICATE: 'Duplicate',
  AUDIT_QUEUED: 'Audit Queued',
  AUDITING: 'Auditing',
  AUDITED: 'Audited',
  FAILED: 'Failed',
};

export function formatWebsiteSearchCampaignStatus(status: WebsiteSearchCampaignStatus) {
  return CAMPAIGN_STATUS_LABELS[status] ?? status;
}

export function formatWebsiteCandidateStatus(status: WebsiteCandidateStatus) {
  return CANDIDATE_STATUS_LABELS[status] ?? status;
}
