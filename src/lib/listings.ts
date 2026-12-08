import {
  InventoryItemStatus,
  ListingStatus,
  ListingType,
  ListingVisibility,
} from '@prisma/client';
import { z } from 'zod';

const sanitizeSlug = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

export const slugifyListing = (value: string) => sanitizeSlug(value ?? '');
export const slugifyInventoryItem = (value: string) => sanitizeSlug(value ?? '');

const cleanOptionalString = (value: unknown) => {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length ? trimmed : undefined;
};

export const parseImageList = (value: unknown): string[] => {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value
      .map((entry) => (typeof entry === 'string' ? entry.trim() : ''))
      .filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(/\r?\n|,/)
      .map((entry) => entry.trim())
      .filter(Boolean);
  }
  return [];
};

const metadataSchema = z.record(z.string(), z.unknown());

const createListingSchema = z
  .object({
    inventoryTitle: z.string().trim().min(1),
    inventorySlug: z.string().trim().optional(),
    inventoryDescription: z.string().trim().optional(),
    category: z.string().trim().optional(),
    condition: z.string().trim().optional(),
    location: z.string().trim().optional(),
    sku: z.string().trim().optional(),
    vin: z.string().trim().optional(),
    serialNumber: z.string().trim().optional(),
    estimatedValue: z.number().int().min(0).optional().nullable(),
    images: z.array(z.string().trim()).optional(),
    metadata: metadataSchema.optional().nullable(),
    inventoryStatus: z.nativeEnum(InventoryItemStatus).default(InventoryItemStatus.DRAFT),
    listingSlug: z.string().trim().optional(),
    listingType: z.nativeEnum(ListingType).default(ListingType.CLASSIFIED),
    visibility: z.nativeEnum(ListingVisibility).default(ListingVisibility.LINK_ONLY),
    listingStatus: z.nativeEnum(ListingStatus).default(ListingStatus.DRAFT),
    titleOverride: z.string().trim().optional(),
    descriptionOverride: z.string().trim().optional(),
    price: z.number().int().min(0).optional().nullable(),
    currency: z.string().trim().toLowerCase().default('usd'),
    contactEnabled: z.boolean().default(true),
    offerEnabled: z.boolean().default(false),
    publishedAt: z.string().datetime().optional().nullable(),
    expiresAt: z.string().datetime().optional().nullable(),
  })
  .superRefine((data, ctx) => {
    if (data.listingType === ListingType.FIXED_PRICE && typeof data.price !== 'number') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Fixed-price listings require a price',
        path: ['price'],
      });
    }
  });

export type CreateListingPayload = z.infer<typeof createListingSchema>;

export type NormalizedCreateListingPayload = Omit<
  CreateListingPayload,
  | 'inventorySlug'
  | 'inventoryDescription'
  | 'category'
  | 'condition'
  | 'location'
  | 'sku'
  | 'vin'
  | 'serialNumber'
  | 'images'
  | 'listingSlug'
  | 'titleOverride'
  | 'descriptionOverride'
  | 'publishedAt'
  | 'expiresAt'
> & {
  inventorySlug: string;
  listingSlug: string;
  inventoryDescription?: string;
  category?: string;
  condition?: string;
  location?: string;
  sku?: string;
  vin?: string;
  serialNumber?: string;
  titleOverride?: string;
  descriptionOverride?: string;
  images: string[];
  publishedAt: Date | null;
  expiresAt: Date | null;
};

export function normalizeCreateListingPayload(body: unknown): NormalizedCreateListingPayload {
  const base =
    body && typeof body === 'object' ? { ...(body as Record<string, unknown>) } : {};

  if ('images' in base) {
    base.images = parseImageList(base.images);
  }

  const payload = createListingSchema.parse(base);
  const inventorySlug = slugifyInventoryItem(payload.inventorySlug ?? payload.inventoryTitle);
  const listingSlug = slugifyListing(
    payload.listingSlug ?? payload.titleOverride ?? payload.inventoryTitle,
  );
  const publishedAt =
    payload.listingStatus === ListingStatus.PUBLISHED
      ? payload.publishedAt
        ? new Date(payload.publishedAt)
        : new Date()
      : payload.publishedAt
        ? new Date(payload.publishedAt)
        : null;

  return {
    ...payload,
    inventorySlug,
    inventoryDescription: cleanOptionalString(payload.inventoryDescription),
    category: cleanOptionalString(payload.category),
    condition: cleanOptionalString(payload.condition),
    location: cleanOptionalString(payload.location),
    sku: cleanOptionalString(payload.sku),
    vin: cleanOptionalString(payload.vin),
    serialNumber: cleanOptionalString(payload.serialNumber),
    titleOverride: cleanOptionalString(payload.titleOverride),
    descriptionOverride: cleanOptionalString(payload.descriptionOverride),
    listingSlug,
    images: parseImageList(payload.images),
    publishedAt,
    expiresAt: payload.expiresAt ? new Date(payload.expiresAt) : null,
  };
}

export function formatMinorUnits(value: number | null | undefined, currency = 'usd') {
  if (typeof value !== 'number') return 'Price on request';
  const amount = value / 100;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency.toUpperCase()} ${amount.toFixed(2)}`;
  }
}

export function resolveListingTitle(listing: {
  titleOverride?: string | null;
  inventoryItem?: { title?: string | null } | null;
}) {
  return listing.titleOverride?.trim() || listing.inventoryItem?.title?.trim() || 'Untitled listing';
}

export function resolveListingDescription(listing: {
  descriptionOverride?: string | null;
  inventoryItem?: { description?: string | null } | null;
}) {
  return (
    listing.descriptionOverride?.trim() ||
    listing.inventoryItem?.description?.trim() ||
    ''
  );
}
