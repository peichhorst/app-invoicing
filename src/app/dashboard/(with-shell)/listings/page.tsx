import { queryWindow, type ListQuery } from '@/lib/list-pagination';
import { QueryPagination } from '@/components/lists/ListPagination';
import Link from 'next/link';
import { Plus, Store } from 'lucide-react';
import { redirect } from 'next/navigation';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { formatMinorUnits, parseImageList, resolveListingTitle } from '@/lib/listings';
import { getListingScope } from '@/app/api/listings/utils';
import { inventoryStatusClasses, listingStatusClasses, visibilityClasses } from './utils';

export const dynamic = 'force-dynamic';

export default async function ListingsPage({ searchParams }: { searchParams?: Promise<ListQuery> }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/');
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

  const range = queryWindow(listings.length, await searchParams);
  const visibleRows = listings.slice(range.start, range.end);
  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900">Listings</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Manage seller-owned inventory listings separately from the billing `Products` catalog.
          </p>
        </div>
        <Link
          href="/dashboard/listings/new"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-primary-700"
        >
          <Plus className="h-4 w-4" />
          Add Listing
        </Link>
      </div>

      {listings.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-zinc-200 bg-white p-12 text-center shadow-sm">
          <Store className="mx-auto h-12 w-12 text-zinc-400" />
          <h2 className="mt-4 text-lg font-semibold text-zinc-900">No listings</h2>
          <p className="mt-2 text-sm text-zinc-500">
            Start by creating an inventory item and its first listing wrapper.
          </p>
          <Link
            href="/dashboard/listings/new"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-brand-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-primary-700"
          >
            <Plus className="h-4 w-4" />
            Add Listing
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {visibleRows.map((listing) => {
            const images = parseImageList(listing.inventoryItem.images);
            const title = resolveListingTitle(listing);
            return (
              <Link
                key={listing.id}
                href={`/dashboard/listings/${listing.id}`}
                className="overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="grid gap-0 md:grid-cols-[220px_minmax(0,1fr)]">
                  <div className="bg-zinc-100">
                    {images[0] ? (
                      <img
                        src={images[0]}
                        alt={title}
                        className="h-full min-h-[180px] w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full min-h-[180px] items-center justify-center bg-zinc-100 text-sm font-semibold uppercase tracking-[0.3em] text-zinc-400">
                        No image
                      </div>
                    )}
                  </div>
                  <div className="space-y-4 p-5">
                    <div className="flex flex-wrap gap-2">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.25em] ${listingStatusClasses[listing.status] ?? 'bg-zinc-100 text-zinc-700'}`}>
                        {listing.status}
                      </span>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.25em] ${visibilityClasses[listing.visibility] ?? 'bg-zinc-100 text-zinc-700'}`}>
                        {listing.visibility}
                      </span>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.25em] ${inventoryStatusClasses[listing.inventoryItem.status] ?? 'bg-zinc-100 text-zinc-700'}`}>
                        Item {listing.inventoryItem.status}
                      </span>
                    </div>

                    <div>
                      <h2 className="text-xl font-semibold text-zinc-900">{title}</h2>
                      <p className="mt-1 text-sm uppercase tracking-[0.2em] text-zinc-500">
                        {listing.listingType.replace('_', ' ')}
                      </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">Price</p>
                        <p className="mt-1 text-sm text-zinc-900">{formatMinorUnits(listing.price, listing.currency)}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">Public URL</p>
                        <p className="mt-1 truncate text-sm text-brand-primary-700">/listings/{listing.slug}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">Location</p>
                        <p className="mt-1 text-sm text-zinc-900">{listing.inventoryItem.location || 'Not set'}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">Updated</p>
                        <p className="mt-1 text-sm text-zinc-900">
                          {new Date(listing.updatedAt).toLocaleDateString('en-US')}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
      <QueryPagination range={range} />
    </div>
  );
}
