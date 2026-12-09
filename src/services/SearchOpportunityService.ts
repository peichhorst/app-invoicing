import { WEBSITE_AUDIT_SOURCE } from '@/lib/website-audit-report';
import type { Prisma } from '@prisma/client';
import prisma from '@/lib/prisma';
import {
  SearchOpportunityFilters,
  SearchOpportunityInput,
  SearchOpportunityRecord,
  SearchOpportunityStatus,
  SearchOpportunityUpsertResult,
  SearchOpportunitySortBy,
} from '@/types/search-opportunity';

type SearchOpportunityUpdatePayload = {
  status?: SearchOpportunityStatus;
  notes?: string;
  tags?: string[];
  title?: string;
  companyName?: string;
  contactName?: string;
  email?: string;
  phone?: string;
  companyWebsite?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  source?: string;
  url?: string;
  description?: string;
  employmentType?: string;
  opportunityType?: string;
  location?: string;
  remoteStatus?: string;
  compensationText?: string;
  compensationMin?: number | null;
  compensationMax?: number | null;
  datePosted?: string | null;
  dateFound?: string | null;
  score?: number | null;
};

const DEFAULT_PAGE_SIZE = 20;
type ExistingOpportunity = Pick<SearchOpportunityRecord, 'id' | 'title' | 'source' | 'notes' | 'tags'>;

export class SearchOpportunityService {
  private static normalizeText(value?: string) {
    return value?.trim() || undefined;
  }

  private static normalizeUrl(value?: string) {
    if (!value) return undefined;
    try {
      const normalized = value.includes('://') ? value : `https://${value}`;
      const url = new URL(normalized);
      return url.toString().replace(/\/+$/, '');
    } catch {
      return undefined;
    }
  }

  private static parseDate(value?: string | number) {
    if (!value) return undefined;
    const candidate = typeof value === 'number' ? value : Date.parse(value);
    if (Number.isNaN(candidate)) return undefined;
    return new Date(candidate);
  }

  private static mergeNotes(existing?: string | null, incoming?: string | null) {
    const parts = [existing?.trim(), incoming?.trim()].filter(Boolean);
    return parts.length ? parts.join('\n\n') : undefined;
  }

  private static mergeTags(existing?: string[] | null, incoming?: string[] | null) {
    const all = [...(existing ?? []), ...(incoming ?? [])].map((value) => value.trim()).filter(Boolean);
    return Array.from(new Set(all));
  }

  private static buildOrderBy(sortBy: SearchOpportunitySortBy, sortOrder: 'asc' | 'desc') {
    return { [sortBy]: sortOrder };
  }

  static async upsert(
    userId: string,
    companyId: string,
    payload: SearchOpportunityInput
  ): Promise<SearchOpportunityUpsertResult> {
    const now = new Date();
    const normalizedUrl = this.normalizeUrl(payload.url);
    const normalizedCompany = this.normalizeText(payload.companyName);
    const normalizedTitle = this.normalizeText(payload.title);

    let existing: ExistingOpportunity | null = null;
    if (payload.source && payload.externalId) {
      existing = await prisma.searchOpportunity.findFirst({
        where: {
          companyId,
          source: payload.source,
          externalId: payload.externalId,
        },
      }) as ExistingOpportunity | null;
    }

    if (
      !existing &&
      normalizedCompany &&
      normalizedTitle &&
      normalizedUrl
    ) {
      existing = await prisma.searchOpportunity.findFirst({
        where: {
          companyId,
          companyName: normalizedCompany,
          title: normalizedTitle,
          url: normalizedUrl,
        },
      }) as ExistingOpportunity | null;
    }

    const canonicalData = {
      title: payload.title,
      companyName: payload.companyName,
      contactName: this.normalizeText(payload.contactName),
      email: this.normalizeText(payload.email),
      phone: this.normalizeText(payload.phone),
      companyWebsite: this.normalizeUrl(payload.companyWebsite),
      addressLine1: this.normalizeText(payload.addressLine1),
      addressLine2: this.normalizeText(payload.addressLine2),
      city: this.normalizeText(payload.city),
      state: this.normalizeText(payload.state),
      postalCode: this.normalizeText(payload.postalCode),
      country: this.normalizeText(payload.country),
      source: payload.source,
      sourceType: payload.sourceType,
      externalId: payload.externalId,
      url: normalizedUrl,
      description: payload.description,
      employmentType: payload.employmentType,
      opportunityType: payload.opportunityType ?? payload.sourceType,
      location: payload.location,
      remoteStatus: payload.remoteStatus,
      compensationText: payload.compensationText,
      compensationMin: payload.compensationMin,
      compensationMax: payload.compensationMax,
      datePosted: this.parseDate(payload.datePosted ?? undefined),
      score: payload.score,
      rawPayload: payload.rawPayload,
    };

    const mergedNotes = this.mergeNotes(existing?.notes ?? undefined, payload.notes ?? undefined);
    const mergedTags = this.mergeTags(existing?.tags ?? undefined, payload.tags ?? undefined);

    if (existing) {
      const updateData: Partial<SearchOpportunityRecord> = {
        ...canonicalData,
        notes: mergedNotes,
        tags: mergedTags,
        lastSeenAt: now,
        updatedAt: now,
      };
      const opportunity = await prisma.searchOpportunity.update({
        where: { id: existing.id },
        data: updateData,
      });
      return { opportunity, isNew: false };
    }

    const created = await prisma.searchOpportunity.create({
      data: {
        ...canonicalData,
        userId,
        companyId,
        status: payload.status ?? 'NEW',
        tags: mergedTags,
        notes: mergedNotes,
        dateFound: this.parseDate(payload.dateFound) ?? now,
        createdAt: now,
        updatedAt: now,
        lastSeenAt: now,
      },
    });

    return { opportunity: created, isNew: true };
  }

  static async getById(id: string, companyId: string) {
    return prisma.searchOpportunity.findFirst({
      where: {
        id,
        companyId,
      },
    });
  }

  static async update(
    id: string,
    companyId: string,
    payload: SearchOpportunityUpdatePayload
  ) {
    const existing = await prisma.searchOpportunity.findFirst({
      where: {
        id,
        companyId,
      },
    }) as ExistingOpportunity | null;
    if (!existing) return null;

    const updateData: Prisma.SearchOpportunityUpdateInput = {
      lastSeenAt: new Date(),
      updatedAt: new Date(),
    };
    if (payload.title !== undefined) updateData.title = payload.title.trim() || existing.title;
    if (payload.companyName !== undefined) updateData.companyName = this.normalizeText(payload.companyName) ?? null;
    if (payload.contactName !== undefined) updateData.contactName = this.normalizeText(payload.contactName) ?? null;
    if (payload.email !== undefined) updateData.email = this.normalizeText(payload.email) ?? null;
    if (payload.phone !== undefined) updateData.phone = this.normalizeText(payload.phone) ?? null;
    if (payload.companyWebsite !== undefined) updateData.companyWebsite = this.normalizeUrl(payload.companyWebsite) ?? null;
    if (payload.addressLine1 !== undefined) updateData.addressLine1 = this.normalizeText(payload.addressLine1) ?? null;
    if (payload.addressLine2 !== undefined) updateData.addressLine2 = this.normalizeText(payload.addressLine2) ?? null;
    if (payload.city !== undefined) updateData.city = this.normalizeText(payload.city) ?? null;
    if (payload.state !== undefined) updateData.state = this.normalizeText(payload.state) ?? null;
    if (payload.postalCode !== undefined) updateData.postalCode = this.normalizeText(payload.postalCode) ?? null;
    if (payload.country !== undefined) updateData.country = this.normalizeText(payload.country) ?? null;
    if (payload.source !== undefined) updateData.source = this.normalizeText(payload.source) ?? existing.source;
    if (payload.url !== undefined) updateData.url = this.normalizeUrl(payload.url) ?? null;
    if (payload.description !== undefined) updateData.description = this.normalizeText(payload.description) ?? null;
    if (payload.employmentType !== undefined) updateData.employmentType = this.normalizeText(payload.employmentType) ?? null;
    if (payload.opportunityType !== undefined) updateData.opportunityType = this.normalizeText(payload.opportunityType) ?? null;
    if (payload.location !== undefined) updateData.location = this.normalizeText(payload.location) ?? null;
    if (payload.remoteStatus !== undefined) updateData.remoteStatus = this.normalizeText(payload.remoteStatus) ?? null;
    if (payload.compensationText !== undefined) updateData.compensationText = this.normalizeText(payload.compensationText) ?? null;
    if (payload.compensationMin !== undefined) updateData.compensationMin = payload.compensationMin;
    if (payload.compensationMax !== undefined) updateData.compensationMax = payload.compensationMax;
    if (payload.datePosted !== undefined) updateData.datePosted = payload.datePosted ? this.parseDate(payload.datePosted) ?? null : null;
    if (payload.dateFound !== undefined) updateData.dateFound = payload.dateFound ? this.parseDate(payload.dateFound) ?? null : null;
    if (payload.score !== undefined) updateData.score = payload.score;
    if (payload.status) {
      updateData.status = payload.status;
    }
    if (payload.notes) {
      updateData.notes = this.mergeNotes(existing.notes ?? undefined, payload.notes);
    }
    if (payload.tags) {
      updateData.tags = this.mergeTags(existing.tags ?? undefined, payload.tags);
    }

    return prisma.searchOpportunity.update({
      where: { id },
      data: updateData,
    });
  }

  static async delete(id: string, companyId: string) {
    const deleted = await prisma.searchOpportunity.deleteMany({
      where: {
        id,
        companyId,
      },
    });

    if (deleted.count === 0) return null;

    return { id };
  }

  static async search(companyId: string, filters: SearchOpportunityFilters = {}) {
    const {
      status,
      source,
      excludeWebsiteAudits,
      remoteStatus,
      scoreMin,
      scoreMax,
      compensationMin,
      compensationMax,
      datePostedAfter,
      datePostedBefore,
      dateFoundAfter,
      dateFoundBefore,
      query,
      page = 1,
      limit = DEFAULT_PAGE_SIZE,
      sortBy = 'lastSeenAt',
      sortOrder = 'desc',
    } = filters;

    const where: Prisma.SearchOpportunityWhereInput = { companyId };

    if (status && status.length > 0) {
      where.status = { in: status };
    }
    if (source && source.length > 0) {
      where.source = { in: source };
    } else if (excludeWebsiteAudits) {
      where.source = { not: WEBSITE_AUDIT_SOURCE };
    }
    if (remoteStatus && remoteStatus.length > 0) {
      where.remoteStatus = { in: remoteStatus };
    }
    if (scoreMin !== undefined || scoreMax !== undefined) {
      where.score = {};
      if (scoreMin !== undefined) where.score.gte = scoreMin;
      if (scoreMax !== undefined) where.score.lte = scoreMax;
    }
    if (compensationMin !== undefined) {
      where.compensationMin = { gte: compensationMin };
    }
    if (compensationMax !== undefined) {
      where.compensationMax = { lte: compensationMax };
    }
    if (datePostedAfter || datePostedBefore) {
      where.datePosted = {};
      if (datePostedAfter) where.datePosted.gte = datePostedAfter;
      if (datePostedBefore) where.datePosted.lte = datePostedBefore;
    }
    if (dateFoundAfter || dateFoundBefore) {
      where.dateFound = {};
      if (dateFoundAfter) where.dateFound.gte = dateFoundAfter;
      if (dateFoundBefore) where.dateFound.lte = dateFoundBefore;
    }
    if (query?.trim()) {
      where.OR = [
        { title: { contains: query, mode: 'insensitive' } },
        { companyName: { contains: query, mode: 'insensitive' } },
        { contactName: { contains: query, mode: 'insensitive' } },
        { email: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
        { notes: { contains: query, mode: 'insensitive' } },
      ];
    }

    const safeLimit = Math.max(5, Math.min(limit, 200));
    const safePage = Math.max(1, page);
    const skip = (safePage - 1) * safeLimit;
    const orderBy = this.buildOrderBy(sortBy, sortOrder);

    const [items, totalCount] = await Promise.all([
      prisma.searchOpportunity.findMany({
        where,
        orderBy: [orderBy],
        skip,
        take: safeLimit,
      }),
      prisma.searchOpportunity.count({ where }),
    ]);

    return {
      items,
      totalCount,
      totalPages: Math.max(1, Math.ceil(totalCount / safeLimit)),
      currentPage: safePage,
    };
  }
}
