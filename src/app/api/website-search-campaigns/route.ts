import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { parseWebsiteSearchKeywords } from '@/lib/websites/parseKeywords';
import { WebsiteSearchCampaignService } from '@/services/WebsiteSearchCampaignService';
import type { WebsiteSearchCampaignInput } from '@/types/website-search';

const campaignSchema = z.object({
  name: z.string().min(1),
  industry: z.string().min(1),
  location: z.string().optional(),
  keywords: z.union([z.array(z.string()), z.string()]).optional(),
  maxDomains: z.preprocess(
    (value) => (value === '' || value === null || value === undefined ? undefined : Number(value)),
    z.number().int().min(1).max(50).optional(),
  ),
  discoveryProvider: z.string().min(1),
});

const getErrorMessage = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user?.companyId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = campaignSchema.parse(await request.json());
    const campaign = await WebsiteSearchCampaignService.create(user.id, user.companyId, {
      ...body,
      keywords: parseWebsiteSearchKeywords(body.keywords),
    } as WebsiteSearchCampaignInput);

    return NextResponse.json(campaign, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues.map((issue) => issue.message).join(', ') }, { status: 400 });
    }
    console.error('Website search campaign POST error', error);
    return NextResponse.json({ error: getErrorMessage(error, 'Failed to create website search campaign') }, { status: 500 });
  }
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user?.companyId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const campaigns = await WebsiteSearchCampaignService.list(user.companyId);
    return NextResponse.json(campaigns);
  } catch (error) {
    console.error('Website search campaigns GET error', error);
    return NextResponse.json({ error: getErrorMessage(error, 'Failed to load website search campaigns') }, { status: 500 });
  }
}
