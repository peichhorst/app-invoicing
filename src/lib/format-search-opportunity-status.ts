import { SearchOpportunityStatus } from '@/types/search-opportunity';

const statusLabelOverrides: Record<SearchOpportunityStatus, string> = {
  NEW: 'New',
  SAVED: 'Saved',
  REVIEWING: 'Reviewing',
  CONTACTED: 'Contacted',
  REPLIED: 'Replied',
  APPLIED: 'Applied',
  INTERVIEWING: 'Interviewing',
  WON: 'Won',
  LOST: 'Lost',
  IGNORED: 'Ignored',
};

export function formatSearchOpportunityStatus(status: SearchOpportunityStatus) {
  return statusLabelOverrides[status] ?? status;
}
