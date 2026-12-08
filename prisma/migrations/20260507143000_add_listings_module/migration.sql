CREATE TYPE "InventoryItemStatus" AS ENUM ('DRAFT', 'ACTIVE', 'ARCHIVED', 'SOLD');
CREATE TYPE "ListingType" AS ENUM ('CLASSIFIED', 'FIXED_PRICE', 'AUCTION');
CREATE TYPE "ListingVisibility" AS ENUM ('PRIVATE', 'LINK_ONLY', 'EMBEDDED', 'PUBLIC');
CREATE TYPE "ListingStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'PAUSED', 'CLOSED', 'SOLD', 'EXPIRED');

CREATE TABLE "InventoryItem" (
  "id" TEXT NOT NULL,
  "companyId" TEXT,
  "userId" TEXT,
  "title" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT,
  "category" TEXT,
  "condition" TEXT,
  "location" TEXT,
  "sku" TEXT,
  "vin" TEXT,
  "serialNumber" TEXT,
  "estimatedValue" INTEGER,
  "images" JSONB,
  "metadata" JSONB,
  "status" "InventoryItemStatus" NOT NULL DEFAULT 'DRAFT',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "InventoryItem_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Listing" (
  "id" TEXT NOT NULL,
  "inventoryItemId" TEXT NOT NULL,
  "companyId" TEXT,
  "userId" TEXT,
  "slug" TEXT NOT NULL,
  "listingType" "ListingType" NOT NULL DEFAULT 'CLASSIFIED',
  "visibility" "ListingVisibility" NOT NULL DEFAULT 'LINK_ONLY',
  "status" "ListingStatus" NOT NULL DEFAULT 'DRAFT',
  "titleOverride" TEXT,
  "descriptionOverride" TEXT,
  "price" INTEGER,
  "currency" TEXT NOT NULL DEFAULT 'usd',
  "contactEnabled" BOOLEAN NOT NULL DEFAULT true,
  "offerEnabled" BOOLEAN NOT NULL DEFAULT false,
  "publishedAt" TIMESTAMP(3),
  "expiresAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "Listing_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Listing_slug_key" ON "Listing"("slug");
CREATE INDEX "InventoryItem_companyId_idx" ON "InventoryItem"("companyId");
CREATE INDEX "InventoryItem_userId_idx" ON "InventoryItem"("userId");
CREATE INDEX "InventoryItem_slug_idx" ON "InventoryItem"("slug");
CREATE INDEX "InventoryItem_status_idx" ON "InventoryItem"("status");
CREATE INDEX "Listing_companyId_idx" ON "Listing"("companyId");
CREATE INDEX "Listing_userId_idx" ON "Listing"("userId");
CREATE INDEX "Listing_inventoryItemId_idx" ON "Listing"("inventoryItemId");
CREATE INDEX "Listing_status_idx" ON "Listing"("status");
CREATE INDEX "Listing_visibility_idx" ON "Listing"("visibility");

ALTER TABLE "InventoryItem"
ADD CONSTRAINT "InventoryItem_companyId_fkey"
FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "InventoryItem"
ADD CONSTRAINT "InventoryItem_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Listing"
ADD CONSTRAINT "Listing_inventoryItemId_fkey"
FOREIGN KEY ("inventoryItemId") REFERENCES "InventoryItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Listing"
ADD CONSTRAINT "Listing_companyId_fkey"
FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Listing"
ADD CONSTRAINT "Listing_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
