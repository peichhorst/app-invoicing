import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { SearchOpportunityService } from '@/services/SearchOpportunityService';
import { SearchOpportunityFilters, SearchOpportunityInput, SearchOpportunitySortBy, SortOrder } from '@/types/search-opportunity';

const makeErrorResponse = (status: number, message: string, details?: unknown) =>
  NextResponse.json({ error: message, details }, { status });

const normalizeOptionalUrl = (value: unknown) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.includes('://') ? trimmed : `https://${trimmed}`;
};

const payloadSchema = z.object({
  title: z.string().min(1),
  companyName: z.string().optional(),
  contactName: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
  companyWebsite: z.preprocess(normalizeOptionalUrl, z.string().url().optional()),
  addressLine1: z.string().optional(),
  addressLine2: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  postalCode: z.string().optional(),
  country: z.string().optional(),
  source: z.string().min(1),
  sourceType: z.string().min(1),
  externalId: z.string().optional(),
  url: z.string().optional(),
  description: z.string().optional(),
  employmentType: z.string().optional(),
  opportunityType: z.string().optional(),
  location: z.string().optional(),
  remoteStatus: z.string().optional(),
  compensationText: z.string().optional(),
  compensationMin: z.preprocess((value) => (value ? Number(value) : undefined), z.number().positive().optional()),
  compensationMax: z.preprocess((value) => (value ? Number(value) : undefined), z.number().positive().optional()),
  datePosted: z.string().optional(),
  dateFound: z.string().optional(),
  score: z.preprocess((value) => (value ? Number(value) : undefined), z.number().optional()),
  tags: z.array(z.string()).optional(),
  notes: z.string().optional(),
  rawPayload: z.record(z.string(), z.unknown()).optional(),
});

const VALID_SORT_FIELDS: SearchOpportunitySortBy[] = ['dateFound', 'datePosted', 'score', 'updatedAt', 'lastSeenAt'];
const VALID_SORT_ORDERS: SortOrder[] = ['asc', 'desc'];
const SOURCE_ALIASES: Record<string, string[]> = {
  'clientwave search': ['ClientWave Search', 'EchoThread Aggregate'],
  'echothread aggregate': ['ClientWave Search', 'EchoThread Aggregate'],
};

const expandSourceAliases = (sources?: string[]) => {
  if (!sources?.length) return undefined;
  return Array.from(
    new Set(
      sources.flatMap((source) => SOURCE_ALIASES[source.toLowerCase()] ?? [source])
    )
  );
};

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user?.companyId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const payload = payloadSchema.parse(body);
    const result = await SearchOpportunityService.upsert(user.id, user.companyId, payload as SearchOpportunityInput);

    return NextResponse.json(result.opportunity, { status: 201 });
  } catch (error: any) {
    console.error('Search opportunity POST error', error);
    if (error instanceof z.ZodError) {
      return makeErrorResponse(
        400,
        'Invalid opportunity payload',
        error.issues.map((err) => err.message)
      );
    }
    return makeErrorResponse(500, error?.message ?? 'Failed to save opportunity');
  }
}

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user?.companyId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const url = new URL(req.url);
    const searchParams = url.searchParams;
    const filters: SearchOpportunityFilters = {
      query: searchParams.get('query') ?? undefined,
      excludeWebsiteAudits: searchParams.get('excludeWebsiteAudits') === 'true',
    };

    const parseList = (param: string | null) =>
      param
        ? param
            .split(',')
            .map((value) => value.trim())
            .filter(Boolean)
        : undefined;

    const parseNumber = (param: string | null) => {
      if (!param) return undefined;
      const asNumber = Number(param);
      return Number.isNaN(asNumber) ? undefined : asNumber;
    };

    const parseDate = (param: string | null) => {
      if (!param) return undefined;
      const parsed = Date.parse(param);
      return Number.isNaN(parsed) ? undefined : new Date(parsed);
    };

    filters.status = parseList(searchParams.get('status')) as SearchOpportunityFilters['status'];
    filters.source = expandSourceAliases(parseList(searchParams.get('source')));
    filters.remoteStatus = parseList(searchParams.get('remoteStatus'));
    filters.scoreMin = parseNumber(searchParams.get('scoreMin'));
    filters.scoreMax = parseNumber(searchParams.get('scoreMax'));
    filters.compensationMin = parseNumber(searchParams.get('compensationMin'));
    filters.compensationMax = parseNumber(searchParams.get('compensationMax'));
    filters.datePostedAfter = parseDate(searchParams.get('datePostedAfter'));
    filters.datePostedBefore = parseDate(searchParams.get('datePostedBefore'));
    filters.dateFoundAfter = parseDate(searchParams.get('dateFoundAfter'));
    filters.dateFoundBefore = parseDate(searchParams.get('dateFoundBefore'));

    const sortByParam = searchParams.get('sortBy');
    if (sortByParam && VALID_SORT_FIELDS.includes(sortByParam as SearchOpportunitySortBy)) {
      filters.sortBy = sortByParam as SearchOpportunitySortBy;
    }
    const sortOrderParam = searchParams.get('sortOrder');
    if (sortOrderParam && VALID_SORT_ORDERS.includes(sortOrderParam as SortOrder)) {
      filters.sortOrder = sortOrderParam as SortOrder;
    }

    filters.page = parseNumber(searchParams.get('page')) ?? undefined;
    filters.limit = parseNumber(searchParams.get('limit')) ?? undefined;

    const result = await SearchOpportunityService.search(user.companyId, filters);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error fetching search opportunities', error);
    return NextResponse.json({ error: error?.message ?? 'Failed to fetch opportunities' }, { status: 500 });
  }
}
