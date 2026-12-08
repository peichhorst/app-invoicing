import prisma from '@/lib/prisma';
import {
  canCancelWebsiteSearchCampaign,
  canStartWebsiteSearchCampaign,
  createEmptyWebsiteSearchCampaignStats,
} from '@/lib/websites/campaign-status';
import { parseWebsiteSearchKeywords } from '@/lib/websites/parseKeywords';
import type {
  WebsiteCandidateStatus,
  WebsiteSearchCampaignDetail,
  WebsiteSearchCampaignInput,
  WebsiteSearchCampaignRecord,
  WebsiteSearchCampaignStats,
} from '@/types/website-search';

type CampaignRecordWithDates = WebsiteSearchCampaignRecord;

function normalizeOptionalText(value?: string) {
  const normalized = value?.trim();
  return normalized || undefined;
}

function normalizeDiscoveryProvider(value?: string) {
  return normalizeOptionalText(value) ?? process.env.WEBSITE_DISCOVERY_PROVIDER ?? 'unconfigured';
}

function normalizeMaxDomains(value?: number) {
  if (!value || Number.isNaN(value)) return 25;
  return Math.max(1, Math.min(50, Math.round(value)));
}

function getRejectedCandidateStatuses(): WebsiteCandidateStatus[] {
  return ['INVALID', 'DUPLICATE', 'FAILED'];
}

export class WebsiteSearchCampaignService {
  private static async buildStatsForCampaignIds(campaignIds: string[]) {
    if (campaignIds.length === 0) {
      return new Map<string, WebsiteSearchCampaignStats>();
    }

    const [candidateGroups, auditGroups, qualifiedCounts] = await Promise.all([
      prisma.websiteCandidate.groupBy({
        by: ['campaignId', 'status'],
        where: { campaignId: { in: campaignIds } },
        _count: { _all: true },
      }),
      prisma.websiteAuditRun.groupBy({
        by: ['campaignId', 'status'],
        where: { campaignId: { in: campaignIds } },
        _count: { _all: true },
      }),
      prisma.websiteAuditRun.groupBy({
        by: ['campaignId'],
        where: {
          campaignId: { in: campaignIds },
          qualificationStatus: { in: ['NEEDS_REVIEW', 'QUALIFIED'] },
        },
        _count: { _all: true },
      }),
    ]);

    const statsMap = new Map<string, WebsiteSearchCampaignStats>();
    for (const campaignId of campaignIds) {
      statsMap.set(campaignId, createEmptyWebsiteSearchCampaignStats());
    }

    for (const group of candidateGroups as Array<{ campaignId: string; status: WebsiteCandidateStatus; _count: { _all: number } }>) {
      const stats = statsMap.get(group.campaignId);
      if (!stats) continue;
      stats.totalCandidates += group._count._all;
      if (group.status === 'DISCOVERED') stats.discoveredCount += group._count._all;
      if (group.status === 'VALID' || group.status === 'AUDIT_QUEUED') stats.queuedCount += group._count._all;
      if (getRejectedCandidateStatuses().includes(group.status)) stats.rejectedCount += group._count._all;
    }

    for (const group of auditGroups as Array<{ campaignId: string; status: string; _count: { _all: number } }>) {
      const stats = statsMap.get(group.campaignId);
      if (!stats) continue;
      if (group.status === 'COMPLETED') stats.auditsCompleted += group._count._all;
      if (group.status === 'FAILED' || group.status === 'TIMED_OUT') stats.auditsFailed += group._count._all;
    }

    for (const group of qualifiedCounts as Array<{ campaignId: string; _count: { _all: number } }>) {
      const stats = statsMap.get(group.campaignId);
      if (!stats) continue;
      stats.qualifiedCount = group._count._all;
    }

    return statsMap;
  }

  private static toRecord(record: CampaignRecordWithDates): WebsiteSearchCampaignRecord {
    return {
      ...record,
      location: record.location ?? undefined,
      keywords: record.keywords ?? [],
      startedAt: record.startedAt ?? undefined,
      completedAt: record.completedAt ?? undefined,
      lastRunAt: record.lastRunAt ?? undefined,
    };
  }

  static async create(userId: string, companyId: string, input: WebsiteSearchCampaignInput) {
    const created = await prisma.websiteSearchCampaign.create({
      data: {
        userId,
        companyId,
        name: input.name.trim(),
        industry: input.industry.trim(),
        location: normalizeOptionalText(input.location) ?? null,
        keywords: parseWebsiteSearchKeywords(input.keywords),
        maxDomains: normalizeMaxDomains(input.maxDomains),
        discoveryProvider: normalizeDiscoveryProvider(input.discoveryProvider),
      },
    });

    return this.toRecord(created as CampaignRecordWithDates);
  }

  static async list(companyId: string): Promise<WebsiteSearchCampaignDetail[]> {
    const campaigns = (await prisma.websiteSearchCampaign.findMany({
      where: { companyId },
      orderBy: [{ createdAt: 'desc' }],
    })) as CampaignRecordWithDates[];

    const statsMap = await this.buildStatsForCampaignIds(campaigns.map((campaign) => campaign.id));

    return campaigns.map((campaign) => ({
      ...this.toRecord(campaign),
      stats: statsMap.get(campaign.id) ?? createEmptyWebsiteSearchCampaignStats(),
    }));
  }

  static async getById(id: string, companyId: string): Promise<WebsiteSearchCampaignDetail | null> {
    const campaign = (await prisma.websiteSearchCampaign.findFirst({
      where: { id, companyId },
    })) as CampaignRecordWithDates | null;

    if (!campaign) {
      return null;
    }

    const statsMap = await this.buildStatsForCampaignIds([campaign.id]);

    return {
      ...this.toRecord(campaign),
      stats: statsMap.get(campaign.id) ?? createEmptyWebsiteSearchCampaignStats(),
    };
  }

  static async listCandidates(campaignId: string, companyId: string) {
    return prisma.websiteCandidate.findMany({
      where: {
        campaignId,
        campaign: {
          companyId,
        },
      },
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  static async start(id: string, companyId: string) {
    const campaign = await prisma.websiteSearchCampaign.findFirst({
      where: { id, companyId },
    });

    if (!campaign) {
      return null;
    }

    if (!canStartWebsiteSearchCampaign(campaign.status)) {
      const error = new Error('Campaign is already active.');
      error.name = 'CampaignAlreadyActiveError';
      throw error;
    }

    const now = new Date();
    const updated = await prisma.websiteSearchCampaign.update({
      where: { id },
      data: {
        status: 'QUEUED',
        startedAt: campaign.startedAt ?? now,
        completedAt: null,
        lastRunAt: now,
      },
    });

    return this.toRecord(updated as CampaignRecordWithDates);
  }

  static async cancel(id: string, companyId: string) {
    const campaign = await prisma.websiteSearchCampaign.findFirst({
      where: { id, companyId },
    });

    if (!campaign) {
      return null;
    }

    if (!canCancelWebsiteSearchCampaign(campaign.status)) {
      return this.toRecord(campaign as CampaignRecordWithDates);
    }

    const now = new Date();
    const updated = await prisma.websiteSearchCampaign.update({
      where: { id },
      data: {
        status: 'CANCELLED',
        completedAt: now,
      },
    });

    return this.toRecord(updated as CampaignRecordWithDates);
  }
}
