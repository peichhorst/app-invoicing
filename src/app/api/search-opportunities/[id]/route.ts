import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { SearchOpportunityService } from '@/services/SearchOpportunityService';
import { SearchOpportunityStatus } from '@/types/search-opportunity';

const patchSchema = z.object({
  status: z.enum([
    'NEW',
    'SAVED',
    'REVIEWING',
    'CONTACTED',
    'REPLIED',
    'APPLIED',
    'INTERVIEWING',
    'WON',
    'LOST',
    'IGNORED',
  ]).optional(),
  notes: z.string().optional(),
  tags: z.array(z.string()).optional(),
});

const putSchema = z.object({
  title: z.string().min(1),
  companyName: z.string().optional(),
  contactName: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
  companyWebsite: z.string().optional(),
  addressLine1: z.string().optional(),
  addressLine2: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  postalCode: z.string().optional(),
  country: z.string().optional(),
  source: z.string().min(1),
  url: z.string().optional(),
  description: z.string().optional(),
  employmentType: z.string().optional(),
  opportunityType: z.string().optional(),
  location: z.string().optional(),
  remoteStatus: z.string().optional(),
  compensationText: z.string().optional(),
  compensationMin: z.preprocess((value) => (value === '' || value === null ? null : value === undefined ? undefined : Number(value)), z.number().positive().nullable().optional()),
  compensationMax: z.preprocess((value) => (value === '' || value === null ? null : value === undefined ? undefined : Number(value)), z.number().positive().nullable().optional()),
  datePosted: z.string().nullable().optional(),
  dateFound: z.string().nullable().optional(),
  score: z.preprocess((value) => (value === '' || value === null ? null : value === undefined ? undefined : Number(value)), z.number().nullable().optional()),
  status: z.enum([
    'NEW',
    'SAVED',
    'REVIEWING',
    'CONTACTED',
    'REPLIED',
    'APPLIED',
    'INTERVIEWING',
    'WON',
    'LOST',
    'IGNORED',
  ]),
  notes: z.string().optional(),
  tags: z.array(z.string()).optional(),
});

type Params = { id: string };
const getErrorMessage = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

export async function GET(_req: NextRequest, context: { params: Promise<Params> }) {
  try {
    const user = await getCurrentUser();
    if (!user?.companyId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    const opportunity = await SearchOpportunityService.getById(id, user.companyId);
    if (!opportunity) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return NextResponse.json(opportunity);
  } catch (error: unknown) {
    console.error('Error fetching opportunity detail', error);
    return NextResponse.json({ error: getErrorMessage(error, 'Failed to load opportunity') }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, context: { params: Promise<Params> }) {
  try {
    const user = await getCurrentUser();
    if (!user?.companyId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    const payload = patchSchema.parse(await req.json());
    const updated = await SearchOpportunityService.update(id, user.companyId, payload as {
      status?: SearchOpportunityStatus;
      notes?: string;
      tags?: string[];
    });

    if (!updated) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return NextResponse.json(updated);
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues.map((err) => err.message).join(', ') }, { status: 400 });
    }
    console.error('Failed to update opportunity', error);
    return NextResponse.json({ error: getErrorMessage(error, 'Failed to update opportunity') }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, context: { params: Promise<Params> }) {
  try {
    const user = await getCurrentUser();
    if (!user?.companyId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    const payload = putSchema.parse(await req.json());
    const updated = await SearchOpportunityService.update(id, user.companyId, {
      ...payload,
      email: payload.email || undefined,
    });

    if (!updated) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return NextResponse.json(updated);
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues.map((err) => err.message).join(', ') }, { status: 400 });
    }
    console.error('Failed to replace opportunity', error);
    return NextResponse.json({ error: getErrorMessage(error, 'Failed to update opportunity') }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, context: { params: Promise<Params> }) {
  try {
    const user = await getCurrentUser();
    if (!user?.companyId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    const deleted = await SearchOpportunityService.delete(id, user.companyId);

    if (!deleted) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error('Failed to delete opportunity', error);
    return NextResponse.json({ error: getErrorMessage(error, 'Failed to delete opportunity') }, { status: 500 });
  }
}
