import { ListingStatus, ListingVisibility } from '@prisma/client';
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import {
  parseImageList,
  resolveListingDescription,
  resolveListingTitle,
} from '@/lib/listings';

export async function GET(
  _request: Request,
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
    include: {
      inventoryItem: true,
      company: true,
      user: true,
    },
  });

  if (!listing) {
    return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
  }

  return NextResponse.json(
    {
      id: listing.id,
      slug: listing.slug,
      listingType: listing.listingType,
      visibility: listing.visibility,
      status: listing.status,
      title: resolveListingTitle(listing),
      description: resolveListingDescription(listing),
      price: listing.price,
      currency: listing.currency,
      contactEnabled: listing.contactEnabled,
      offerEnabled: listing.offerEnabled,
      publishedAt: listing.publishedAt,
      expiresAt: listing.expiresAt,
      inventoryItem: {
        id: listing.inventoryItem.id,
        title: listing.inventoryItem.title,
        category: listing.inventoryItem.category,
        condition: listing.inventoryItem.condition,
        location: listing.inventoryItem.location,
        sku: listing.inventoryItem.sku,
        vin: listing.inventoryItem.vin,
        serialNumber: listing.inventoryItem.serialNumber,
        estimatedValue: listing.inventoryItem.estimatedValue,
        images: parseImageList(listing.inventoryItem.images),
      },
      company: listing.company
        ? {
            name: listing.company.name,
            email: listing.company.email,
            phone: listing.company.phone,
            website: listing.company.website,
          }
        : null,
      user: listing.user
        ? {
            name: listing.user.name,
            email: listing.user.email,
            phone: listing.user.phone,
            website: listing.user.website,
          }
        : null,
    },
    {
      headers: { 'Cache-Control': 'public, max-age=60' },
    },
  );
}
