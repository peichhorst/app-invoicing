import Link from 'next/link';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { notFound, redirect } from 'next/navigation';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import {
  formatMinorUnits,
  parseImageList,
  resolveListingDescription,
  resolveListingTitle,
} from '@/lib/listings';
import { getListingScope } from '@/app/api/listings/utils';
import { inventoryStatusClasses, listingStatusClasses, visibilityClasses } from '../utils';

export const dynamic = 'force-dynamic';

type ListingDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ListingDetailPage({ params }: ListingDetailPageProps) {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/');
  }

  const { id } = await params;
  const scope = getListingScope(user);
  const listing = await prisma.listing.findFirst({
    where: {
      id,
      ...scope.where,
    },
    include: {
      inventoryItem: true,
      company: true,
      user: true,
    },
  });

  if (!listing) {
    notFound();
  }

  const title = resolveListingTitle(listing);
  const description = resolveListingDescription(listing);
  const images = parseImageList(listing.inventoryItem.images);
  const publicHref = `/listings/${listing.slug}`;

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-2">
          <Link
            href="/dashboard/listings"
            className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-500 transition hover:text-zinc-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to listings
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-zinc-900">{title}</h1>
            <p className="mt-1 text-sm text-zinc-500">
              Inventory-backed listing module. This is separate from billing `Products`.
            </p>
          </div>
        </div>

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
          <Link
            href={publicHref}
            target="_blank"
            className="inline-flex items-center gap-2 rounded-full border border-zinc-200 px-3 py-1 text-xs font-semibold uppercase tracking-[0.25em] text-zinc-700 transition hover:border-zinc-400"
          >
            Public page
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,0.9fr)]">
        <div className="space-y-6">
          <section className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-primary-600">Public listing</p>
                <h2 className="text-xl font-semibold text-zinc-900">Presentation</h2>
              </div>
              <p className="text-sm font-medium text-zinc-600">{listing.listingType.replace('_', ' ')}</p>
            </div>

            {images.length ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {images.map((image, index) => (
                  <img
                    key={`${image}-${index}`}
                    src={image}
                    alt={`${title} ${index + 1}`}
                    className="h-56 w-full rounded-2xl border border-zinc-200 object-cover"
                  />
                ))}
              </div>
            ) : (
              <div className="flex h-48 items-center justify-center rounded-2xl border border-dashed border-zinc-200 bg-zinc-50 text-sm font-semibold uppercase tracking-[0.3em] text-zinc-400">
                No images
              </div>
            )}

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">Public URL</p>
                <p className="mt-1 text-sm text-zinc-900">{publicHref}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">Price</p>
                <p className="mt-1 text-sm text-zinc-900">{formatMinorUnits(listing.price, listing.currency)}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">Published</p>
                <p className="mt-1 text-sm text-zinc-900">
                  {listing.publishedAt ? new Date(listing.publishedAt).toLocaleString('en-US') : 'Not published'}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">Expires</p>
                <p className="mt-1 text-sm text-zinc-900">
                  {listing.expiresAt ? new Date(listing.expiresAt).toLocaleString('en-US') : 'No expiry'}
                </p>
              </div>
            </div>

            <div className="mt-6 rounded-2xl bg-zinc-50 p-4">
              <h3 className="text-sm font-semibold text-zinc-900">Description</h3>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-zinc-700">
                {description || 'No public description set yet.'}
              </p>
            </div>
          </section>

          <section className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-primary-600">Inventory item</p>
            <h2 className="mt-1 text-xl font-semibold text-zinc-900">{listing.inventoryItem.title}</h2>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-zinc-700">
              {listing.inventoryItem.description || 'No internal item description set yet.'}
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">Category</p>
                <p className="mt-1 text-sm text-zinc-900">{listing.inventoryItem.category || 'Not set'}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">Condition</p>
                <p className="mt-1 text-sm text-zinc-900">{listing.inventoryItem.condition || 'Not set'}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">Location</p>
                <p className="mt-1 text-sm text-zinc-900">{listing.inventoryItem.location || 'Not set'}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">Estimated value</p>
                <p className="mt-1 text-sm text-zinc-900">
                  {formatMinorUnits(listing.inventoryItem.estimatedValue, listing.currency)}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">SKU</p>
                <p className="mt-1 text-sm text-zinc-900">{listing.inventoryItem.sku || 'Not set'}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">VIN</p>
                <p className="mt-1 text-sm text-zinc-900">{listing.inventoryItem.vin || 'Not set'}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">Serial number</p>
                <p className="mt-1 text-sm text-zinc-900">{listing.inventoryItem.serialNumber || 'Not set'}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">Item slug</p>
                <p className="mt-1 text-sm text-zinc-900">{listing.inventoryItem.slug}</p>
              </div>
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-primary-600">Settings</p>
            <div className="mt-4 space-y-4 text-sm text-zinc-700">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">Contact enabled</p>
                <p className="mt-1">{listing.contactEnabled ? 'Yes' : 'No'}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">Offers enabled</p>
                <p className="mt-1">{listing.offerEnabled ? 'Yes' : 'No'}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">Created by</p>
                <p className="mt-1">{listing.user?.name || listing.user?.email || 'Unknown user'}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">Company</p>
                <p className="mt-1">{listing.company?.name || 'Personal listing'}</p>
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-primary-600">Current limitations</p>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-zinc-700">
              <li>Bidding is not enabled yet, even if the listing type is `AUCTION`.</li>
              <li>Payments and checkout are not connected in this first pass.</li>
              <li>The inquiry form on the public page is a placeholder and does not persist submissions yet.</li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
