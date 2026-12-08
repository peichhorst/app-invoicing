# ClientWave WordPress Plugin Plan

Recorded: November 24, 2026
Status: Proposed; planning only. Implementation has not started.

## Goal

Build a custom ClientWave WordPress plugin, without WooCommerce, that displays ClientWave products and lets customers complete purchases on the WordPress site. ClientWave remains the source of truth for product configuration, clients, invoices, and recurring billing. Stripe securely collects payment details and processes payments.

## Customer experience

1. A business connects its WordPress site to its ClientWave workspace.
2. The business places a product block or shortcode on a page.
3. Customers choose a product and quantity, enter their contact/billing details, and review the price, taxes, fees, and recurring terms where applicable.
4. Checkout uses Stripe's secure payment form within the WordPress experience. Any required bank authentication may involve a redirect.
5. ClientWave creates or matches the client and creates the purchase's invoice. Payment confirmation updates that same invoice.
6. The customer receives one confirmation/receipt and can access the applicable ClientWave invoice or portal link.

Example: A business publishes Monthly Hosting at $24.95. A customer selects two units, reviews $49.90 per month plus any disclosed taxes/fees, authorizes recurring payment, and completes checkout. ClientWave records the client and initial invoice, then manages the agreed recurring billing through one billing engine.

## System responsibilities

| System | Responsibility |
| --- | --- |
| WordPress plugin | Product presentation, quantity controls, checkout UI, and connection settings |
| ClientWave | Authoritative catalog/pricing, workspace permissions, clients, invoices, purchase state, and recurring billing orchestration |
| Stripe | Secure payment-detail collection, payment processing, and payment-status notifications |

The WordPress plugin must not create a second independent subscription schedule. Select one recurring billing engine during implementation and keep ClientWave's records synchronized with it.

## Proposed first release

- Connect one WordPress site to one ClientWave workspace using scoped, revocable credentials.
- Display selected active products using a block or shortcode.
- Support a single product with quantity per checkout initially; defer a full cart.
- Start with one-time purchases, then add subscriptions after the recurring lifecycle is validated.
- Use the existing USD catalog initially.
- Create or match clients within the connected workspace.
- Create the invoice without emailing an unpaid invoice automatically, then update it after confirmed payment.
- Show clear success, pending, failure, and retry states.
- Add subscription checkout with explicit recurring-payment authorization, renewals, failed-payment handling, and cancellation in a later phase.

These release boundaries are recommendations, not final product decisions.

## Backend work required

The existing app API uses signed-in session cookies. It does not yet provide external API keys or a plugin connection flow. The current POST /api/invoices route also sends an invoice email, so the plugin needs a dedicated checkout/invoice lifecycle rather than calling that route unchanged.

Implement:

- Workspace-scoped plugin authentication, connection management, and credential revocation.
- A catalog endpoint exposing only the connected workspace's allowed product data.
- A server-side checkout endpoint that validates product IDs, quantities, availability, prices, currency, taxes, fee responsibility, and subscription cadence.
- Invoice creation with explicit notification control.
- A payment-confirmation handler that updates the existing purchase and invoice.
- Durable purchase identifiers and idempotency so retries cannot duplicate clients, invoices, charges, or subscriptions.
- Reconciliation for pending payments, failed callbacks, refunds, and subscription lifecycle events.

Endpoint names and request schemas are to be designed; this plan does not claim these capabilities already exist.

## Billing and security requirements

- Keep integration credentials on the WordPress server; never expose them in browser JavaScript.
- Keep Stripe secret keys and raw card details out of WordPress pages and ClientWave application logs.
- Derive final amounts on the server; do not trust browser-submitted prices or paid status.
- Route funds through the intended business's Stripe account and verify its connection before checkout.
- Verify Stripe webhook signatures and tolerate duplicate or out-of-order events.
- Treat browser success pages as informational; payment status must come from verified server-side confirmation.
- Freeze purchased descriptions, prices, quantities, taxes, fees, and recurring terms on the invoice/series.
- Agree on one receipt sender to prevent duplicate emails.
- Separate storefront purchases from manually created invoices while keeping reporting consistent.

## Open decisions

- Should products be managed only in ClientWave, or also created/edited through WordPress?
- Block, shortcode, or both?
- Confirm the single-product checkout first-release scope versus a multi-product cart.
- Which existing or new subscription billing engine will own renewals?
- Where do customers manage payment methods, cancellations, and subscription changes?
- How should client matching, guest checkout, and portal access work?
- How should taxes, Stripe processing fees, refunds, discounts, and receipts be presented?
- How will catalog products be scoped to workspaces? The current shared catalog needs an explicit ownership/exposure policy before public storefront access.

## Implementation sequence

1. Confirm product ownership, checkout scope, and recurring billing ownership.
2. Add scoped integration authentication and explicit invoice notification control.
3. Build catalog and one-time checkout endpoints with retry-safe purchase tracking.
4. Build the WordPress plugin connection settings and product display.
5. Add embedded Stripe checkout and confirmed-payment synchronization.
6. Validate the one-time lifecycle in a test environment.
7. Add and validate subscriptions, renewals, failures, and cancellation.
8. Package/version the plugin and document installation, updates, and recovery.

## Acceptance checks

- Only the connected workspace's intended products and records are accessible.
- A successful purchase results in one charge, one invoice, and the correctly matched client.
- Repeated submissions/webhooks do not duplicate financial records or emails.
- Pending or failed payments are never shown as paid.
- Product-price changes do not rewrite existing purchases or agreed subscriptions.
- Refunds and cancellations update the appropriate records without triggering new charges.
- One subscription renewal produces one charge and one associated invoice.
- Revoking the plugin connection prevents new authenticated integration requests.
- Checkout works on mobile and handles required payment authentication.

## Current boundary

This document records the proposed plan only. No plugin, new API credentials, checkout integration, or production purchases were created as part of recording it.
