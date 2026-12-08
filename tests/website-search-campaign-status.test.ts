import { describe, expect, it } from 'vitest';
import {
  canCancelWebsiteSearchCampaign,
  canStartWebsiteSearchCampaign,
  createEmptyWebsiteSearchCampaignStats,
} from '@/lib/websites/campaign-status';

describe('website search campaign status helpers', () => {
  it('allows starting only when the campaign is not already active', () => {
    expect(canStartWebsiteSearchCampaign('DRAFT')).toBe(true);
    expect(canStartWebsiteSearchCampaign('FAILED')).toBe(true);
    expect(canStartWebsiteSearchCampaign('QUEUED')).toBe(false);
    expect(canStartWebsiteSearchCampaign('DISCOVERING')).toBe(false);
    expect(canStartWebsiteSearchCampaign('AUDITING')).toBe(false);
  });

  it('allows cancellation only while the campaign is active', () => {
    expect(canCancelWebsiteSearchCampaign('QUEUED')).toBe(true);
    expect(canCancelWebsiteSearchCampaign('DISCOVERING')).toBe(true);
    expect(canCancelWebsiteSearchCampaign('AUDITING')).toBe(true);
    expect(canCancelWebsiteSearchCampaign('DRAFT')).toBe(false);
    expect(canCancelWebsiteSearchCampaign('COMPLETED')).toBe(false);
  });

  it('creates empty progress stats with all counters zeroed', () => {
    expect(createEmptyWebsiteSearchCampaignStats()).toEqual({
      totalCandidates: 0,
      discoveredCount: 0,
      rejectedCount: 0,
      queuedCount: 0,
      auditsCompleted: 0,
      auditsFailed: 0,
      qualifiedCount: 0,
    });
  });
});
