import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { WebsiteSearchCampaignService } from '@/services/WebsiteSearchCampaignService';

type Params = { id: string };

const getErrorMessage = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

export async function POST(_request: NextRequest, context: { params: Promise<Params> }) {
  try {
    const user = await getCurrentUser();
    if (!user?.companyId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    const campaign = await WebsiteSearchCampaignService.start(id, user.companyId);
    if (!campaign) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return NextResponse.json(campaign);
  } catch (error) {
    if (error instanceof Error && error.name === 'CampaignAlreadyActiveError') {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    console.error('Website search campaign start error', error);
    return NextResponse.json({ error: getErrorMessage(error, 'Failed to start website search campaign') }, { status: 500 });
  }
}
