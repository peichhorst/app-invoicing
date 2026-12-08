import Link from 'next/link';
import { ListingStatus, ListingVisibility } from '@prisma/client';
import { notFound } from 'next/navigation';
import prisma from '@/lib/prisma';
import {
  formatMinorUnits,
  parseImageList,
  resolveListingDescription,
  resolveListingTitle,
} from '@/lib/listings';
import { ListingInquiryPlaceholderForm } from './ListingInquiryPlaceholderForm';

type PublicListingPageProps = {
  params: Promise<{ slug: string }>;
};

export const dynamic = 'force-dynamic';

export default async function PublicListingPage({ params }: PublicListingPageProps) {
  const { slug } = await params;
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
    notFound();
  }

  const title = resolveListingTitle(listing);
  const description = resolveListingDescription(listing);
  const images = parseImageList(listing.inventoryItem.images);
  const contactEmail = listing.company?.email || listing.user?.email || null;
  const contactPhone = listing.company?.phone || listing.user?.phone || null;
  const contactWebsite = listing.company?.website || listing.user?.website || null;
  const sellerName = listing.company?.name || listing.user?.name || 'Seller';

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#f5f7fb_0%,#ffffff_42%)]">
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-brand-primary-600">ClientWave Listing</p>
          <h1 className="max-w-4xl text-4xl font-bold tracking-tight text-zinc-950 sm:text-5xl">{title}</h1>
          <div className="flex flex-wrap gap-3 text-sm text-zinc-500">
            <span>{listing.listingType.replace('_', ' ')}</span>
            <span>{listing.inventoryItem.condition || 'Condition not specified'}</span>
            <span>{listing.inventoryItem.location || 'Location not specified'}</span>
          </div>
        </div>

        <div className="grid gap-8 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.85fr)]">
          <div className="space-y-8">
            <section className="overflow-hidden rounded-[2rem] border border-zinc-200 bg-white shadow-sm">
              {images.length ? (
                <div className="grid gap-px bg-zinc-200 md:grid-cols-2">
                  {images.map((image, index) => (
                    <img
                      key={`${image}-${index}`}
                      src={image}
                      alt={`${title} ${index + 1}`}
                      className="h-72 w-full bg-zinc-100 object-cover"
                    />
                  ))}
                </div>
              ) : (
                <div className="flex h-72 items-center justify-center bg-zinc-100 text-sm font-semibold uppercase tracking-[0.35em] text-zinc-400">
                  No images yet
                </div>
              )}
            </section>

            <section className="rounded-[2rem] border border-zinc-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-zinc-900">Overview</h2>
              <p className="mt-4 whitespace-pre-wrap text-base leading-7 text-zinc-700">
                {description || 'No public description has been added for this listing yet.'}
              </p>
            </section>

            <section className="rounded-[2rem] border border-zinc-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-zinc-900">Item details</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Detail label="Category" value={listing.inventoryItem.category} />
                <Detail label="Condition" value={listing.inventoryItem.condition} />
                <Detail label="Location" value={listing.inventoryItem.location} />
                <Detail label="SKU" value={listing.inventoryItem.sku} />
                <Detail label="VIN" value={listing.inventoryItem.vin} />
                <Detail label="Serial number" value={listing.inventoryItem.serialNumber} />
              </div>
            </section>

            {listing.contactEnabled ? <ListingInquiryPlaceholderForm slug={listing.slug} /> : null}
          </div>

          <aside className="space-y-6">
            <section className="rounded-[2rem] border border-zinc-200 bg-white p-6 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-primary-600">Asking price</p>
              <p className="mt-3 text-4xl font-bold tracking-tight text-zinc-950">
                {formatMinorUnits(listing.price, listing.currency)}
              </p>
              {listing.offerEnabled ? (
                <p className="mt-3 text-sm text-zinc-500">Offers are enabled for this listing. Payment and offer capture are not wired yet.</p>
              ) : null}
              {listing.listingType === 'AUCTION' ? (
                <p className="mt-3 text-sm text-zinc-500">Auction bidding is planned for a later phase. This page is presentation-only for now.</p>
              ) : null}
            </section>

            <section className="rounded-[2rem] border border-zinc-200 bg-white p-6 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-primary-600">Seller</p>
              <h2 className="mt-2 text-xl font-semibold text-zinc-900">{sellerName}</h2>
              <div className="mt-4 space-y-3 text-sm text-zinc-700">
                {contactEmail ? (
                  <p>
                    Email:{' '}
                    <a href={`mailto:${contactEmail}`} className="font-semibold text-brand-primary-700 hover:underline">
                      {contactEmail}
                    </a>
                  </p>
                ) : null}
                {contactPhone ? <p>Phone: {contactPhone}</p> : null}
                {contactWebsite ? (
                  <p>
                    Website:{' '}
                    <a
                      href={contactWebsite.startsWith('http') ? contactWebsite : `https://${contactWebsite}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-brand-primary-700 hover:underline"
                    >
                      {contactWebsite}
                    </a>
                  </p>
                ) : null}
                {!contactEmail && !contactPhone && !contactWebsite ? (
                  <p className="text-zinc-500">Seller contact details have not been published yet.</p>
                ) : null}
              </div>
            </section>

            <section className="rounded-[2rem] border border-zinc-200 bg-white p-6 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-primary-600">About this page</p>
              <ul className="mt-4 space-y-3 text-sm leading-6 text-zinc-700">
                <li>This listing is powered by ClientWave’s new Listings module, not the billing `Products` catalog.</li>
                <li>Payments and bidding are intentionally out of scope for this first release.</li>
                <li>The stable listing slug route is ready for later embed and external publishing work.</li>
              </ul>
            </section>

            <Link
              href="/"
              className="inline-flex text-sm font-semibold text-brand-primary-700 transition hover:text-brand-primary-800"
            >
              Powered by ClientWave
            </Link>
          </aside>
        </div>
      </div>
    </main>
  );
}

function Detail({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="rounded-2xl bg-zinc-50 p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">{label}</p>
      <p className="mt-2 text-sm text-zinc-900">{value || 'Not specified'}</p>
    </div>
  );
}
