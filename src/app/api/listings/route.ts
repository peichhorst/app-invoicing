import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import prisma from '@/lib/prisma';
import {
  normalizeCreateListingPayload,
  parseImageList,
  resolveListingDescription,
  resolveListingTitle,
} from '@/lib/listings';
import {
  generateUniqueListingSlug,
  getListingScope,
  requireListingsUser,
} from './utils';

export async function GET() {
  const user = await requireListingsUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const scope = getListingScope(user);
  const listings = await prisma.listing.findMany({
    where: scope.where,
    include: {
      inventoryItem: true,
    },
    orderBy: [
      { updatedAt: 'desc' },
      { createdAt: 'desc' },
    ],
  });

  return NextResponse.json(
    listings.map((listing) => ({
      ...listing,
      title: resolveListingTitle(listing),
      description: resolveListingDescription(listing),
      inventoryItem: {
        ...listing.inventoryItem,
        images: parseImageList(listing.inventoryItem.images),
      },
    })),
  );
}

export async function POST(request: Request) {
  const user = await requireListingsUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const normalized = normalizeCreateListingPayload(body);
    const scope = getListingScope(user);
    const listingSlug = await generateUniqueListingSlug(prisma, normalized.listingSlug);

    const created = await prisma.$transaction(async (tx) => {
      const inventoryItem = await tx.inventoryItem.create({
        data: {
          companyId: scope.companyId,
          userId: user.id,
          title: normalized.inventoryTitle,
          slug: normalized.inventorySlug,
          description: normalized.inventoryDescription,
          category: normalized.category,
          condition: normalized.condition,
          location: normalized.location,
          sku: normalized.sku,
          vin: normalized.vin,
          serialNumber: normalized.serialNumber,
          estimatedValue: normalized.estimatedValue ?? null,
          images: normalized.images.length ? normalized.images : undefined,
          metadata: normalized.metadata ?? undefined,
          status: normalized.inventoryStatus,
        },
      });

      return tx.listing.create({
        data: {
          inventoryItemId: inventoryItem.id,
          companyId: scope.companyId,
          userId: user.id,
          slug: listingSlug,
          listingType: normalized.listingType,
          visibility: normalized.visibility,
          status: normalized.listingStatus,
          titleOverride: normalized.titleOverride,
          descriptionOverride: normalized.descriptionOverride,
          price: normalized.price ?? null,
          currency: normalized.currency,
          contactEnabled: normalized.contactEnabled,
          offerEnabled: normalized.offerEnabled,
          publishedAt: normalized.publishedAt,
          expiresAt: normalized.expiresAt,
        },
        include: {
          inventoryItem: true,
        },
      });
    });

    return NextResponse.json({
      ...created,
      title: resolveListingTitle(created),
      description: resolveListingDescription(created),
      inventoryItem: {
        ...created.inventoryItem,
        images: parseImageList(created.inventoryItem.images),
      },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error('Create listing failed', error);
    return NextResponse.json({ error: 'Failed to create listing' }, { status: 500 });
  }
}
