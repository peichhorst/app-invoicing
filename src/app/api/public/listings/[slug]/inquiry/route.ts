import { ListingStatus, ListingVisibility } from '@prisma/client';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';

const inquirySchema = z.object({
  name: z.string().trim().min(1),
  email: z.string().trim().email(),
  message: z.string().trim().min(1),
});

export async function POST(
  request: Request,
  context: { params: Promise<Record<string, string | string[] | undefined>> },
) {
  const params = await context.params;
  const slug = typeof params?.slug === 'string' ? params.slug : undefined;
  if (!slug) {
    return NextResponse.json({ error: 'Missing listing slug' }, { status: 400 });
  }

  const listing = await prisma.listing.findFirst({
    where: {
      slug,
      status: ListingStatus.PUBLISHED,
      visibility: {
        in: [ListingVisibility.LINK_ONLY, ListingVisibility.EMBEDDED, ListingVisibility.PUBLIC],
      },
    },
    select: {
      id: true,
      contactEnabled: true,
    },
  });

  if (!listing || !listing.contactEnabled) {
    return NextResponse.json({ error: 'Listing inquiry is unavailable' }, { status: 404 });
  }

  try {
    await inquirySchema.parseAsync(await request.json());
    return NextResponse.json(
      {
        message:
          'Inquiry capture is not wired yet. Use the seller contact details shown on the listing for now.',
      },
      { status: 202 },
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to submit inquiry' }, { status: 500 });
  }
}
