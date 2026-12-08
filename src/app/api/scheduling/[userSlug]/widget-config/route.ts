import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { buildFallbackBookingWidgetConfig } from '@/lib/booking-widget-config';

export const dynamic = 'force-dynamic';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  Vary: 'Origin',
};

const normalizeSlug = (slug: string): string => slug.trim().toLowerCase();
const slugToName = (slug: string): string =>
  slug.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();

const isUnknownSlugArgumentError = (error: unknown) => {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return message.includes('Unknown argument `slug`');
};

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function GET(request: NextRequest) {
  try {
    const { pathname } = request.nextUrl;
    const segments = pathname.split('/');
    const userSlug = segments[segments.length - 2]?.trim();

    if (!userSlug) {
      return NextResponse.json({ error: 'Missing user slug' }, { status: 400, headers: corsHeaders });
    }

    const normalizedSlug = normalizeSlug(userSlug);
    const nameCandidate = slugToName(normalizedSlug);

    const buildBaseWhere = (includeSlug: boolean) => {
      const or: any[] = [
        { id: normalizedSlug },
        { email: { equals: normalizedSlug, mode: 'insensitive' as const } },
        { name: { equals: nameCandidate, mode: 'insensitive' as const } },
      ];
      if (includeSlug) {
        or.splice(1, 0, { slug: { equals: normalizedSlug, mode: 'insensitive' as const } });
      }
      return { OR: or };
    };

    const queryUser = async (includeSlug: boolean) =>
      prisma.user.findFirst({
        where: buildBaseWhere(includeSlug),
        select: {
          timezone: true,
          enablePhone: true,
          enableVideo: true,
          enableInPerson: true,
          logoDataUrl: true,
          company: { select: { logoUrl: true } },
        },
      });

    let user;
    try {
      user = await queryUser(true);
    } catch (error) {
      if (!isUnknownSlugArgumentError(error)) throw error;
      user = await queryUser(false);
    }

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404, headers: corsHeaders });
    }

    const config = buildFallbackBookingWidgetConfig(user);
    return NextResponse.json(config, { headers: corsHeaders });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: 'Failed to load widget config', details: message }, { status: 500, headers: corsHeaders });
  }
}
