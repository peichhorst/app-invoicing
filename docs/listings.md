# Listings

ClientWave now includes a dedicated Listings module for seller-owned inventory.

Important:
- Listings are separate from billing `Products`.
- Use `Products` for service/billing catalog records tied to invoicing workflows.
- Use Listings for public-facing inventory, classifieds, fixed-price listings, and future auction flows.

## Data Model

Phase 1 introduces two new records:

- `InventoryItem`: the underlying item or asset
- `Listing`: the public wrapper that controls visibility, public slug, pricing, and contact settings

This keeps billing catalog logic out of classified/auction inventory.

## Dashboard Paths

- `/dashboard/listings`
- `/dashboard/listings/new`
- `/dashboard/listings/{id}`

From the dashboard, users can:
- create a new inventory-backed listing
- view listing status, visibility, and public URL
- see item details such as category, condition, SKU, VIN, serial number, and images

## Public Paths

- Public page: `/listings/{slug}`
- Public JSON endpoint: `/api/public/listings/{slug}`

Public listings only resolve when:
- the listing status is `PUBLISHED`
- the visibility is `LINK_ONLY`, `EMBEDDED`, or `PUBLIC`

`PRIVATE` listings do not render publicly.

## Current Scope

This first pass includes:
- inventory item creation
- listing creation
- dashboard list and detail views
- public listing page
- inquiry placeholder form

This first pass does not include:
- bidding
- payment checkout
- persistent inquiry capture
- WordPress/plugin publishing

## Usage Example

Example flow:
1. Open `Dashboard -> Listings`.
2. Click `Add Listing`.
3. Enter the inventory item details, such as title, condition, location, and image URLs.
4. Configure the listing wrapper, including listing type, visibility, status, optional public slug, and price.
5. Save the listing.
6. Open the listing detail page to review the generated public route.
7. If the listing is `PUBLISHED` and not `PRIVATE`, share `/listings/{slug}` directly.

## Notes

- `Listing.slug` is the stable public route key.
- `InventoryItem.slug` is separate internal item identity and does not replace billing `Product.slug`.
- Auction-type listings are allowed structurally, but bidding behavior is intentionally deferred.
