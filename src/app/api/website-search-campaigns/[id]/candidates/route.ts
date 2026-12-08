import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { WebsiteSearchCampaignService } from '@/services/WebsiteSearchCampaignService';

type Params = { id: string };

const getErrorMessage = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

export async function GET(_request: NextRequest, context: { params: Promise<Params> }) {
  try {
    const user = await getCurrentUser();
    if (!user?.companyId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    const campaign = await WebsiteSearchCampaignService.getById(id, user.companyId);
    if (!campaign) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const candidates = await WebsiteSearchCampaignService.listCandidates(id, user.companyId);
    return NextResponse.json(candidates);
  } catch (error) {
    console.error('Website search campaign candidates GET error', error);
    return NextResponse.json({ error: getErrorMessage(error, 'Failed to load website candidates') }, { status: 500 });
  }
}
