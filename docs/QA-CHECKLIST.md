# QA Checklist

Last Updated: 2026-11-25

Detailed repeatable QA flows and screenshot recipes live in `docs/TEST-PROCEDURES.md`.

## Minimum Smoke Set (Pre-Deploy / Canary)
- [ ] Register new user account.
- [ ] Login with the same user and confirm authenticated session (`/api/auth/me`).
- [ ] Create client record.
- [ ] Create and send invoice from standard New Invoice flow.
- [ ] Complete online invoice payment flow and verify paid status.
- [ ] Run refund flow (full or partial) and verify invoice/payment status sync.
- [ ] Confirm webhook reconciliation updates invoice state after payment/refund events.

## Opportunity Discovery
- [ ] Run Opportunity Search (`ClientWave Search` source) and save a relevant result; verify it lands in `/dashboard/opportunities` instead of Leads.
- [ ] Paste a domain into the `Manual Website Audit` card on `/dashboard/opportunities`; verify it saves as a `Website Audit` source record, includes a non-empty score/tags/notes payload, and appears in the saved opportunities list without a full page reload.
- [ ] Create a website search campaign from `/dashboard/opportunities/website-search` with name, industry, location, keywords, max domains, and discovery provider; verify the detail page loads with `DRAFT` status and zeroed progress counters.
- [ ] Start a website search campaign and confirm it transitions to `QUEUED`, records `lastRunAt`, and prevents duplicate concurrent starts with a clear API/UI error.
- [ ] Cancel a queued or active website search campaign and confirm it transitions to `CANCELLED` without affecting other campaigns.
- [ ] Use the Opportunities list filters (status, source, remote/on-site, compensation, posted/found dates, score) and update a record (status/note) to confirm persistence.
- [ ] Confirm the saved opportunities list keeps primary actions visible without requiring a wide horizontal scroll.
- [ ] Delete a saved opportunity from the list and confirm it disappears immediately without affecting other saved records.

## Billing + Stripe
- [ ] Client-facing invoice/proposal emails set `Reply-To` to company email when configured, with user email fallback only when company email is missing.
- [ ] Settings > Integrations outbound email preference persists, `Send from connected Gmail` is only selectable while Google is connected, and disconnecting Google resets the preference to ClientWave.
- [ ] Connect Stripe (Express) from business settings succeeds.
- [ ] Account ID displays correctly after connection.
- [ ] Webhook delivery updates invoice payment status in database.
- [ ] Connect webhook events still resolve company/account when `stripe-account` header is missing but payload includes `"account"`.
- [ ] Refund action updates invoice status and UI badges correctly.
- [ ] Refund API can process refunds when Stripe IDs are present on `Payment` even if missing on `Invoice`.
- [ ] Refund API uses the connected Stripe account (company or owner) and sends either `payment_intent` or `charge` (not both).
- [ ] Refund modal no longer shows "View public invoice", keeps labels stacked above fields, and right-aligns submit action.
- [ ] Refund flow enforces service-only refunds (processing fees non-refundable) and shows that policy in the refund modal.
- [ ] "View Public Invoice" appears in invoice actions and on invoice detail page when `shortCode` exists.
- [ ] Invoice toasts show "Invoice Partially Refunded" with purple styling for `PARTIALLY_REFUNDED` changes.
- [ ] Resend action opens a modal with `Send as Original` and `Send as Reminder`, and reminder badges/copy only appear for reminder sends.
- [ ] Manual "Mark Paid" flow requires selecting method (Venmo/Zelle/Check/Cash/Other) and stores it on payment metadata.
- [ ] Invoice checkout shows Card/ACH tabs automatically when both methods are enabled for the business.
- [ ] If **Client pays Stripe fees** is enabled, switching Card vs ACH re-prices totals using the selected method fee schedule.
- [ ] If **Business absorbs Stripe fees** is enabled, checkout keeps all enabled methods available in the main Stripe form.
- [ ] If ACH is selected but Stripe account rejects ACH, fallback to card re-prices using card fee schedule (no undercharge).
- [ ] Invoice list, invoice detail, client portal, public invoice view, generated PDF, and Stripe checkout all show/use the same base invoice amount derived from current line items before any client-paid processing fee is added.
- [ ] If a legacy invoice has a corrupted cached `Invoice.total`, online checkout still prices from current line items (`quantity`, `unitPrice`, `taxRate`) instead of overcharging from the stale header total.
- [ ] `pnpm audit:invoice-totals` reports no header/item drift after migrations are applied, and `pnpm audit:invoice-totals --fix` clears any intentionally seeded mismatch.
- [ ] Reporting page shows consolidated Payments Activity table (event, source, method, amount impact, reference) scoped correctly by user/team role.
- [ ] Public invoice/client-portal "Pay online" buttons route to `/payment?seller=...&invoice=...` and PDF/public views render company-level payment methods.
- [ ] Voided invoices do not appear in the client portal and cannot be opened from public `/p/{shortCode}` view/PDF routes.
- [ ] Client portal quick actions do not say `No invoices yet` when invoices exist without a public short-code; they still provide invoice/navigation actions.
- [ ] Client portal invoice cards show a `Pay online` action for payable invoices even when the invoice does not have a public short-code.
- [ ] Public client portal still loads in storage-restricted browsers (for example private mode or embedded mobile/email browsers) without crashing if `localStorage` access is blocked.
- [ ] Invoice PDF filename format is `Company - Client - Invoice {invoiceNumber}.pdf` for direct download and email attachment.
- [ ] Stripe payment method toggles persist in business settings (Card/ACH).
- [ ] Stripe fee responsibility selection persists in Business Settings (`Business absorbs` vs `Client pays`).
- [ ] Invoice checkout only shows enabled methods from business settings.
- [ ] Validation prevents disabling both Card and ACH at the same time.
- [ ] Invoices status column shows payment source for paid invoices (`Paid Online` vs `Marked Paid`).
- [ ] Invoice status normalization is consistent: active unpaid invoices use `OPEN` in write paths, legacy `UNPAID` records are handled compatibly in filters/views, and sent/unpaid filtering includes `OPEN`.
- [ ] Invoices table `Unpaid` badge shows sent-count once (no duplicate secondary sent line).
- [ ] Invoices actions show `Issue Refund` only for Stripe payments and `Mark Refunded` only for manual payments.
- [ ] Online checkout success no longer calls manual mark-paid path; paid source remains Stripe (webhook-driven status update).
- [ ] Checkout Credit Card/Bank Transfer segmented tabs render as a continuous control without a white seam/background showing between tab buttons.

## Invoicing UX
- [ ] In standard New Invoice form, enabling recurring creates both the invoice and recurring schedule record (not invoice-only).
- [ ] Saving a draft invoice from either standard or recurring New Invoice flow does not fail on duplicate `invoiceNumber`; both draft paths rely on `InvoiceService` auto-number retry instead of pre-allocating a manual number in the server action.
- [ ] New Invoice and Recurring Invoice editors use `Save Without Sending` plus `Send Invoice` action labels instead of `Save Draft`.
- [ ] Saving an invoice without sending persists it as payable/reportable `OPEN` with `sentCount = 0`, so it appears in reporting and client portal/payment flows without being labeled `Sent`.
- [ ] In the invoice editor, clicking `Save Without Sending` only shows the saving state on that button; it does not also flip `Send Invoice` into a `Sending...` state.
- [ ] Editing an existing invoice repopulates `Issue Date` and `Due Date` correctly in the editor date inputs.
- [ ] Proposal creation supports either a lead or a client, proposal list/detail/public views render the correct recipient in both cases, and completing or converting a signed lead-backed proposal auto-creates/reuses the client before downstream contract/invoice generation.
- [ ] Invoice delete behavior is lifecycle-safe: only `DRAFT` with no payments is hard-deleted; all other deletes transition invoice status to `VOID` while preserving payment/reporting records.
- [ ] Invoices action column icons are visually consistent: resend/email icon uses the same white branded icon-button style as other actions, and delete action uses a trash-can icon.
- [ ] Draft invoices use a direct `Send invoice` action from the invoice list, while previously sent invoices still open the resend/reminder choice modal.
- [ ] Invoice list/detail/client-portal/public-view status labels distinguish internal `Draft` from finalized `Open`, and only show `Sent` after `sentCount` is incremented by an actual email send.
- [ ] Client portal and public invoice/PDF routes do not expose internal `DRAFT` invoices, and finalized open invoices still show client-facing payment actions when Stripe is configured.
- [ ] Client portal `Invoices` tab shows the invoice list without the redundant quick-action row underneath it.
- [ ] Public `/p/{shortCode}/view` invoice page still loads during partial production rollouts where `RecurringInvoice.stripeFeeResponsibility` or unrelated newer `User` columns may not be migrated yet; the route falls back instead of server-crashing.
- [ ] Paid invoices expose a paid-date editor on both the invoices list and invoice detail page, and saving it updates the invoice `paidAt` date used by reporting.
- [ ] After editing a paid invoice date, the dashboard PDF, public `/p/{shortCode}` view, payment config/status response, and regenerated official PDF all reflect the updated `paidAt` value.
- [ ] Paid invoice PDFs omit the separate `Date` row in the header and show only `Paid on`.
- [ ] Clicking `Edit` on an invoice opens the editor with the existing invoice values loaded, and saving updates the same invoice instead of creating a new one.
- [ ] Invoice edit mode remains loadable during partial production rollouts where `RecurringInvoice.stripeFeeResponsibility` is not present yet; edit page and save path fall back cleanly instead of crashing.
- [ ] Non-void invoices always expose public invoice actions, including older records that originally lacked a short-code: dashboard `Public Invoice`, invoice detail `View Public Invoice`, and client-portal `View details` / `Download PDF`.
- [ ] Single invoice detail page hides the Messages section, and renders Notes above Payments.
- [ ] Invoice detail page amount-due actions include `Copy Payment Link` for `/payment?seller=...&invoice=...` and keep a separate `Backup Pay` action that opens Stripe Checkout session flow.
- [ ] Invoice detail page secondary backup payment action label reads `View Payment Link` (no amount shown).
- [ ] Preview and emailed PDF match for branding, colors, and payment methods.
- [ ] Browser tabs keep the fixed ClientWave icon and blue theme color on Profile, Settings, public, and dashboard routes regardless of uploaded company/user logos or theme selection.
- [ ] Invoice preview hides Payment Terms section, always shows Notes (with fallback when empty), and uses enlarged logo sizing consistent with invoice PDF/email header.
- [ ] Hidden payment method boxes do not render when values are unset.
- [ ] Long invoice item lists do not break payment-method section unexpectedly.
- [ ] "Click Here to Pay Invoice Online" renders consistently where enabled.
- [ ] Editing an existing invoice does not allow client reassignment in UI, and API rejects tampered `clientId` updates with a clear 400 error.
- [ ] Invoice email uses branded `View Public Portal` CTA (not text link), and unpaid PDF payment page also includes the same branded portal CTA when a portal token exists.
- [ ] Invoice email payment CTA row shows `Pay Invoice Online` (only when Stripe online payment is enabled) and always shows `Access Client Portal` to its right.
- [ ] Invoice emails send to client as primary recipient and BCC the sender copy (when different), without sending a separate second copy email.
- [ ] Invoice due on today's date is not treated as overdue until the next calendar day (status, reminders, and portal overdue counters follow the same rule).

## Auth + Landing
- [ ] Playwright smoke passes for `login -> create/send invoice` using configured E2E credentials.
- [ ] A newly registered or newly switched user session does not inherit invoice/message toast baselines from a previous account in the same browser tab.
- [ ] Onboarding now includes an `Integrations` step between `Business` and `Scheduling` for business-capable users, and between `Profile` and `Scheduling` when business settings are skipped.
- [ ] Owner/admin onboarding step order is `Business -> Profile -> Integrations -> Scheduling`, required onboarding fields use a red asterisk on the field label itself (for example `Business Name`), and onboarding-only field order prioritizes business identity plus profile contact details before optional integrations/scheduling setup.
- [ ] Onboarding Profile keeps account-access settings low-priority: password is not shown there, and login email change appears near the bottom under an optional `Account access` section.
- [ ] Onboarding Scheduling hides `Share & Embed`; Settings Scheduling shows `Share & Embed` at the top, and when no days are enabled it displays `Choose available days below to enable your booking link and embed widget.`
- [ ] Industry dropdown puts `Photography & Videography` first and `Web Development / Design` second, and the web-development industry keyword set includes search-oriented terms such as `web development`, `web design`, `remote web development`, `WordPress`, and `WooCommerce`.
- [ ] Business onboarding never shows `My Business` as the visible `Business Name` placeholder; it uses a neutral example placeholder instead, and onboarding placeholder text renders with lighter contrast than entered values.
- [ ] Dashboard Quick Actions shows `Opportunities` as the entry point label for `/dashboard/opportunities?mode=search`.
- [ ] Home page scheduling section highlights the public booking experience with timezone-aware scheduling, embeddable booking, and Google Calendar sync messaging.
- [ ] Home and Scheduling appointments render through the shared `AppointmentScheduleTable` component with matching table formatting and action-column behavior.
- [ ] Home dashboard appointments section uses the same action-capable bookings table as Scheduling page (reschedule/cancel/delete parity).
- [ ] Scheduling appointments refresh on load/action. Upcoming is ordered by start time ascending and Past by start time descending.
- [ ] After booking is confirmed on public booking page, the top request-intro block (`Book a session / Schedule Meeting / Select date and time...`) is hidden.
- [ ] After Google Calendar OAuth, user is redirected to `/dashboard/settings?tab=integrations` and the Integrations tab is active on load.
- [ ] User-menu primary CTA label is `Login / Register` for guests and `Dashboard` for authenticated users.
- [ ] Open the profile menu during a support session and check that **Switch back** shows the original account email. A normal session has no return action.
- [ ] Switch into another Superadmin and an unconfirmed user. Return to the original account from each. The unconfirmed user still requires verification on normal sign-in.
- [ ] In `/dashboard/onboarding`, saving Profile/Business steps auto-advances and scrolls the page to top so the next step header is immediately visible.
- [ ] Lead CSV import creates `Lead` records assigned to the current user (visible under My Leads), and client import rejects lead-template files with a clear guidance error.
- [ ] Sidebar nav no longer jumps on initial dashboard load: role-gated items (Reporting/Compliance/Products/Team/Superadmin Users) are server-resolved and render in final state on first paint.
- [ ] Booking success confirmation shows timezone labels once per user context (viewer + optional host), without repeating timezone suffix on both start and end times.
- [ ] Scheduling page embed snippet uses `data-user-id` (stable user ID) rather than slug-based attributes, matching Settings/Onboarding embed behavior.
- [ ] Settings uses a dedicated Integrations tab for Google connections, while the Scheduling tab focuses only on Share & Embed, Meeting Types, and availability controls.
- [ ] Scheduling meeting duration keeps the preset buttons (`15/30/45/60/90/120`) and also supports a custom whole-minute duration from 5 to 480 minutes, with the selected custom value persisting across save/reload.
- [ ] Auth UI shows human-readable sign-in messages (e.g., incorrect email/password) and never renders raw JSON/error blobs from auth endpoints.
- [ ] Root layout, home page, and public portal do not server-crash when an authenticated user has a malformed `proTrialEndsAt` value; plan helpers treat invalid trial dates as non-active instead of throwing.
- [ ] Email-change verification links resolve at `/settings/email/verify/{token}`, and legacy query-style links (`/settings/email/verify?token=...`) redirect correctly instead of 404.
- [ ] Floating actions show Chat + Download App together across pages, with Download App styled to match Chat and hidden automatically when already installed/standalone.
- [ ] Header alignment consistent across login/reset/dashboard pages.
- [ ] Landing hero screenshots render and load optimized assets.
- [ ] Footer renders as intended on desktop/mobile.

## Listings
- [ ] Create a new listing from `/dashboard/listings/new` and confirm it creates both an `InventoryItem` and a `Listing` without touching the billing `Product` catalog.
- [ ] Confirm `/dashboard/listings` shows the listing title, price, status, visibility, and public slug route.
- [ ] Open `/dashboard/listings/{id}` and verify inventory details, listing settings, and public link rendering.
- [ ] Publish a listing with visibility `LINK_ONLY` or `PUBLIC` and confirm `/listings/{slug}` renders the public listing page.
- [ ] Confirm `PRIVATE` or non-`PUBLISHED` listings do not resolve on the public route or `/api/public/listings/{slug}`.
- [ ] Submit the public inquiry placeholder form and confirm it validates inputs and returns the placeholder response instead of persisting or charging anything.

## Product Ops
- [ ] Open `/dashboard/readiness`. Follow the first open check, read its environment and pass criteria, and confirm CSV, JSON and print contain the same workflow results.

## Session Sign-off Template
- Date:
- Change:
- Scope:
- Result: Pass / Fail
- Notes:

## Session Sign-off
- Date: 2026-11-25
- Change: Replaced the landing-page hero’s personal dashboard image with a real capture of fictional sample workspace data.
- Scope: `src/app/page.tsx`, `public/screenshot-dashboard.png`, `public/screenshot-dashboard-2.svg`, `docs/QA-CHECKLIST.md`
- Result: Pass (static asset integration)
- Notes: Landing-page source references the copied 2670 × 1979 image; the poster was visually verified without confetti and video walkthrough assertions passed. Browser render/lint/build were not run because `pnpm` and project dependencies are unavailable in this Windows shell. Invoice #INV-0001 remains Open/unpaid; no email, payment, or deployment.

- Date: 2026-07-14
- Change: Added the Phase 1 and Phase 2 website-search pipeline foundation: dedicated Prisma models, domain-normalization utilities, campaign CRUD/start-cancel APIs, and dashboard screens for website search campaigns.
- Scope: `prisma/schema.prisma`, `prisma/migrations/20260714090000_add_website_search_pipeline/migration.sql`, `src/types/website-search.ts`, `src/lib/websites/*`, `src/services/WebsiteSearchCampaignService.ts`, `src/app/api/website-search-campaigns/**`, `src/app/dashboard/(with-shell)/opportunities/website-search/**`, `src/components/website-search/**`, `src/app/dashboard/(with-shell)/opportunities/page.tsx`, `tests/normalize-domain.test.ts`, `tests/website-search-campaign-status.test.ts`, `docs/opportunities.md`, `docs/QA-CHECKLIST.md`, `docs/DECISIONS.md`, `docs/TODO.md`, `MEMORY.md`
- Result: Pass
- Notes: Verified with `pnpm exec prisma generate`, `pnpm exec tsc --noEmit --pretty false`, and `npx vitest run tests/normalize-domain.test.ts tests/website-search-campaign-status.test.ts tests/website-audit.test.ts tests/plan.test.ts tests/invoice-display.test.ts tests/invoice-status.test.ts`. Phase 2 intentionally stops before discovery jobs, candidate validation, or audit workers.

- Date: 2026-07-13
- Change: Added the first real Website Audit flow so manual opportunity audits fetch the homepage, score it with deterministic checks, and save structured findings/tags/notes into the dedicated `Website Audit` source.
- Scope: `src/services/WebsiteAuditService.ts`, `src/app/api/search-opportunities/audit/route.ts`, `src/components/opportunities/ManualWebsiteAuditEntry.tsx`, `tests/website-audit.test.ts`, `docs/opportunities.md`, `docs/QA-CHECKLIST.md`, `docs/DECISIONS.md`, `MEMORY.md`
- Result: Pass
- Notes: Verified with `pnpm exec tsc --noEmit --pretty false` and `npx vitest run tests/website-audit.test.ts tests/plan.test.ts tests/invoice-display.test.ts tests/invoice-status.test.ts`. I did not run a browser click-through of the dashboard audit flow from this shell.

- Date: 2026-07-08
- Change: Changed `Save Without Sending` for invoices and recurring invoices to finalize as payable/reportable `OPEN` invoices instead of internal `DRAFT`, while keeping `sentCount = 0` until an email is actually sent.
- Scope: `src/lib/invoice-status.ts`, `src/app/dashboard/(with-shell)/invoices/new/CreateInvoiceEditorClient.tsx`, `src/app/dashboard/(with-shell)/invoices/recurring-new/page.tsx`, `src/app/api/invoices/[id]/route.ts`, `src/app/dashboard/(with-shell)/invoices/page.tsx`, `src/app/dashboard/(with-shell)/invoices/[id]/page.tsx`, `src/app/client/[token]/page.tsx`, `src/app/p/[slug]/view/page.tsx`, `src/app/recurring-new/page.tsx`, `tests/invoice-status.test.ts`, `docs/invoices.md`, `docs/QA-CHECKLIST.md`, `docs/DECISIONS.md`, `MEMORY.md`
- Result: Pass
- Notes: Verified with `npx vitest run tests/invoice-display.test.ts tests/invoice-status.test.ts` and `npx tsc -p tsconfig.json --noEmit`. I did not run a browser E2E flow for save-without-send -> portal/reporting visibility from this shell.

- Date: 2026-07-08
- Change: Hardened invoice amount rendering and online-payment pricing so stale cached `Invoice.total` values no longer leak into client portal, public invoice view, or Stripe pricing flows when line items still reflect the correct amount.
- Scope: `prisma/migrations/20260708120000_enforce_invoice_totals_from_items/migration.sql`, `scripts/audit-invoice-totals.ts`, `package.json`, `src/lib/invoice-display.ts`, `src/app/api/payments/config/route.ts`, `src/app/api/payments/create-intent/route.ts`, `src/app/api/stripe/v1/create-payment-intent/route.ts`, `src/app/api/stripe/v1/calculate/route.ts`, `src/app/client/[token]/page.tsx`, `src/app/p/[slug]/view/page.tsx`, `src/components/InvoicePDF.tsx`, `tests/invoice-display.test.ts`, `docs/invoices.md`, `docs/QA-CHECKLIST.md`, `docs/DECISIONS.md`, `docs/TODO.md`, `MEMORY.md`
- Result: Pass
- Notes: Verified with `npx vitest run tests/invoice-display.test.ts` and `npx tsc -p tsconfig.json --noEmit`. I did not run a live production checkout from this shell.

- Date: 2026-05-07
- Change: Added the separate Listings module with `InventoryItem` + `Listing`, dashboard list/create/detail views, public listing route, public JSON endpoint, and inquiry placeholder flow while leaving billing `Product` untouched.
- Scope: `prisma/schema.prisma`, `prisma/migrations/20260507143000_add_listings_module/migration.sql`, `src/lib/listings.ts`, `src/app/api/listings/*`, `src/app/api/public/listings/*`, `src/app/dashboard/(with-shell)/listings/*`, `src/app/listings/[slug]/*`, `src/app/dashboard/DashboardSidebar.tsx`, `docs/listings.md`, `docs/overview.md`, `docs/DECISIONS.md`, `docs/QA-CHECKLIST.md`
- Result: Pass
- Notes: Verified with `wsl.exe -d Ubuntu-22.04 bash -lc 'cd /home/petere2103/projects/app-invoicing && corepack pnpm prisma generate'` and `corepack pnpm exec tsc --noEmit --pretty false`. I did not run browser/E2E coverage or apply the new migration to a live database in this shell.

- Date: 2026-04-03
- Change: Repaired `SearchOpportunity` schema drift by adding the missing contact/address fields plus `leadId` relation that the app code already expected, restoring opportunities list loads.
- Scope: `prisma/migrations/20260403191500_sync_search_opportunity_schema/migration.sql`
- Result: Pass
- Notes: Applied with `npx prisma migrate deploy` to the local `clientwave_dev` database and regenerated Prisma Client. This was a DB migration gap, not a frontend bug in `OpportunityExplorer`.

- Date: 2026-04-03
- Change: Connected proposals to leads so proposals can start pre-sale, then auto-convert won leads into clients when a signed proposal is completed or converted downstream.
- Scope: `prisma/schema.prisma`, proposal APIs, lead conversion API, proposal editor/views, public proposal page, proposal email helpers, dashboard summary counts
- Result: Pass
- Notes: Verified with `npx prisma generate`, focused eslint on the touched proposal/lead files, and relaxed-rule eslint on legacy high-noise files (`email.ts`, `DocumentEditor.tsx`, public proposal page). Full browser E2E for the end-to-end lead -> signed proposal -> invoice flow is still pending and remains on the TODO list.

- Date: 2026-04-03
- Change: Sidebar business branding now updates immediately after saving company settings instead of waiting for a navigation or full page reload.
- Scope: `src/app/dashboard/DashboardShell.tsx`, `src/app/dashboard/(with-shell)/profile/CompanySettings.tsx`
- Result: Pass
- Notes: Company settings now dispatch a client-side sidebar profile update event on successful save, and the dashboard shell applies that event to both desktop and mobile sidebars. Targeted eslint passed with existing warnings only in `CompanySettings.tsx`.

- Date: 2026-04-03
- Change: Tightened the home-page billing section into a stronger value proposition focused on closing work and collecting payments without extra tool sprawl.
- Scope: `src/app/page.tsx`
- Result: Pass
- Notes: Copy-only refinement of the same billing section. Messaging now emphasizes end-to-end workflow, no extra platform commission layer, fee-control options, accepted payment flexibility, offline mark-paid handling, and refunds in more direct sales language.

- Date: 2026-04-03
- Change: Replaced the home-page `Founder Story` section with billing-focused marketing copy covering proposals, contracts, invoices, recurring payments, Stripe-connected checkout, configurable accepted payment methods, offline payment options, manual mark-paid support, refund handling, and fee responsibility options.
- Scope: `src/app/page.tsx`
- Result: Pass
- Notes: Copy-only landing-page update. Wording intentionally avoids claiming Stripe has no processing fees; instead it highlights that payments run through the connected Stripe account without an extra platform commission layer, that fee handling can be set to business-absorbed or client-paid, and that supported payment workflows include configurable card/ACH, Venmo, Zelle, check, manual paid status, and refunds.

- Date: 2026-04-30
- Change: Split Settings into dedicated `Integrations` and `Scheduling` tabs, moved Google connection out of scheduling, and repointed Google OAuth/settings deep links to the new tab names.
- Scope: `src/app/dashboard/(with-shell)/settings/*`, `src/app/api/auth/google/calendar/callback/route.ts`, appointments/scheduling settings links, onboarding labels
- Result: Pass
- Notes: Verified with `pnpm exec tsc --noEmit --pretty false`. Legacy `tab=availability` requests still resolve to the renamed `Scheduling` tab for compatibility.

- Date: 2026-04-30
- Change: Added an explicit outbound email provider setting in Settings > Integrations and made Gmail sending opt-in instead of implicit on Google connection.
- Scope: `prisma/schema.prisma`, `src/lib/email.ts`, `src/lib/google-calendar.ts`, `src/app/api/auth/integrations/email-provider/route.ts`, `src/app/dashboard/(with-shell)/settings/IntegrationsPanel.tsx`
- Result: Pass
- Notes: Verified with `pnpm prisma generate` and `pnpm exec tsc --noEmit --pretty false`. Migration file was added for deploy, but I did not apply it to a running database or perform a browser send-flow smoke test in this shell.

- Date: 2026-05-01
- Change: Hotfixed production auth/session compatibility so login and current-user hydration do not hard-fail when `User.outboundEmailProvider` has not been migrated yet.
- Scope: `src/app/api/auth/login/route.ts`, `src/app/api/auth/[...nextauth]/route.ts`, `src/lib/auth.ts`, `src/lib/email.ts`
- Result: Pass
- Notes: Verified with `pnpm exec tsc --noEmit --pretty false`. This is a rollout-compatibility fix; the production database migration for `outboundEmailProvider` still needs to be applied.

- Date: 2026-04-03
- Change: Reordered the three homepage advanced-scheduling feature cards so `Time Zone Aware` appears last in the row after `Embeddable` and `Google Sync`.
- Scope: `src/app/page.tsx`
- Result: Pass
- Notes: Static landing-page content update only; reordered the rendered card blocks without changing copy, styling, or responsive grid behavior.

- Date: 2026-04-02
- Change: Made opportunity deletion idempotent and added in-row delete progress feedback so repeated clicks no longer race into a `P2025` error while the row appears stuck.
- Scope: `src/services/SearchOpportunityService.ts`, `src/components/opportunities/OpportunityExplorer.tsx`
- Result: Pass with caveat
- Notes: The backend now uses `deleteMany` scoped by `id + companyId`, and the UI removes the row immediately while showing `Deleting...` on the action button. Local end-to-end revalidation was interrupted by dev-server compile delays and a transient Postgres recovery restart, so I verified the failure mode from the server log and fixed the race directly.

- Date: 2026-04-02
- Change: Switched registration/onboarding to use a neutral default company placeholder and require a real business name before onboarding can complete.
- Scope: `src/app/api/auth/register/route.ts`, `src/app/api/company/route.ts`, `src/app/dashboard/(with-shell)/profile/CompanySettings.tsx`, `src/lib/company-name.ts`
- Result: Pass
- Notes: Live API smoke on `http://127.0.0.1:3000` confirmed new registrations start with company name `My Business`, onboarding completion with the placeholder returns `400`, and retrying with `Harbor & Pine Studio` succeeds and marks the workspace onboarded. Targeted eslint on the touched files reported only existing warnings in `CompanySettings.tsx`.

- Date: 2026-04-02
- Change: Fixed the Settings profile name field so it reads and saves the user name independently from `companyName`.
- Scope: `src/app/dashboard/(with-shell)/profile/ProfileForm.tsx`
- Result: Pass
- Notes: The `Your Name` input no longer initializes from `companyName` or overwrite it on save. Targeted eslint reported only existing warnings in `ProfileForm.tsx`, with no new errors from this fix.

- Date: 2026-04-02
- Change: Added a new advanced scheduling section to the home page and populated it with a Playwright-captured public booking screenshot.
- Scope: `src/app/page.tsx`, `src/app/dashboard/(with-shell)/onboarding/page.tsx`, `src/app/book/[slug]/page.tsx`, `public/screenshot-booking-public-2.png`
- Result: Pass
- Notes: The screenshot came from a browser-based register -> onboarding step 3 -> public booking flow. During the run I found and fixed a booking-link resolution bug for normalized name slugs. Onboarding step 3 now exposes the public booking link so the flow can be tested there.

- Date: 2026-04-02
- Change: Renamed the homepage booking screenshot asset to a versioned `-2` filename to avoid stale cache when marketing images are refreshed.
- Scope: `src/app/page.tsx`, `public/screenshot-booking-public-2.png`
- Result: Pass
- Notes: Future screenshot replacements should keep incrementing the versioned filename and update the landing-page reference at the same time.

- Date: 2026-04-02
- Change: Added a reusable Playwright capture helper that hides the local Next.js dev badge and refreshed the landing-page booking screenshot to the `-3` version.
- Scope: `scripts/capture-booking-screenshot.mjs`, `src/app/page.tsx`, `public/screenshot-booking-public-3.png`
- Result: Pass
- Notes: The helper hides `nextjs-portal` during capture so local-dev marketing screenshots stay clean while still being generated from the live app.

- Date: 2026-04-02
- Change: Suppressed floating chat/install controls and the dev href debugger on public booking pages.
- Scope: `src/components/FloatingChatButton.tsx`, `src/components/DevHrefEmptyDebugger.tsx`
- Result: Pass
- Notes: This keeps `/book/[slug]` focused on the scheduling experience and prevents dev-only issue/debug UI from polluting public-page screenshots.

- Date: 2026-04-01
- Change: Added delete support for saved opportunities directly from the compact opportunities list.
- Scope: `src/app/api/search-opportunities/[id]/route.ts`, `src/services/SearchOpportunityService.ts`, `src/components/opportunities/OpportunityExplorer.tsx`
- Result: Pass
- Notes: Targeted eslint passed on the touched route/service/component files. A local DB smoke test created a temporary search opportunity, deleted it through `SearchOpportunityService.delete`, and confirmed the row no longer existed. Manual browser deletion still needs in-app click verification from an authenticated session.

- Date: 2026-04-01
- Change: Condensed the saved opportunities list so actions stay visible without a wide, stacked action column.
- Scope: `src/components/opportunities/OpportunityExplorer.tsx`
- Result: Pass
- Notes: The list now combines company/location metadata into the main opportunity column, uses a compact status-update select, and keeps Add Note / Open Source / View Detail on a single visible action row.

- Date: 2026-04-01
- Change: Unified opportunity discovery and saved-opportunity management on `/dashboard/opportunities`, and changed the dashboard quick action to deep-link there in search mode.
- Scope: `src/components/EchoThreadSearch.tsx`, `src/app/dashboard/(with-shell)/opportunities/page.tsx`, `src/components/QuickActions.tsx`, `src/app/dashboard/(with-shell)/page.tsx`
- Result: Pass
- Notes: `ClientWave Search` now renders as an embedded discovery panel on the Opportunities page, and the dashboard no longer hosts a separate standalone search modal.

- Date: 2026-04-01
- Change: Restored `Back to Superadmin` in the header user-menu dropdown during impersonation sessions.
- Scope: `src/components/AppHeader.tsx`
- Result: Pass
- Notes: Header dropdown now checks impersonation cookies plus `/api/auth/me` role state and shows `Back to Superadmin` before Theme/Logout when the current session is impersonating a non-superadmin user.

- Date: 2026-04-01
- Change: Moved `Readiness` below `Users` in the superadmin sidebar section.
- Scope: `src/app/dashboard/DashboardSidebar.tsx`
- Result: Pass
- Notes: `Readiness` no longer appears in the general nav list; it now sits directly under the superadmin `Users` entry and keeps active-state styling.

- Date: 2026-04-01
- Change: Added a distinct `Replied` opportunity status alongside `Contacted` and `Applied` so saved opportunities can track outbound outreach, inbound responses, and formal submissions separately.
- Scope: `prisma/schema.prisma`, `src/types/search-opportunity.ts`, `src/app/api/search-opportunities/[id]/route.ts`, `src/components/opportunities/OpportunityExplorer.tsx`, `src/app/dashboard/(with-shell)/opportunities/[id]/page.tsx`, `src/lib/format-search-opportunity-status.ts`, `docs/opportunities.md`
- Result: Pass
- Notes: `CONTACTED`, `REPLIED`, and `APPLIED` are now separate persisted statuses for clearer pipeline semantics.

- Date: 2026-03-06
- Change: Standardized Scheduling page section layout and banner headers to match Appointment Schedule style.
- Scope: `SchedulingForm`, Scheduling page section order, Google Calendar Sync card heading style.
- Result: Pass
- Notes: Visual QA only (no full build run for this style/layout pass).

- Date: 2026-04-14
- Change: Restored the production build after Next.js route-export and follow-on TypeScript failures across opportunity, proposal/lead-conversion, and dashboard form/sidebar code.
- Scope: `src/app/api/search-opportunities/route.ts`, `src/app/api/search-opportunities/[id]/route.ts`, `src/app/api/search-opportunities/[id]/convert-to-lead/route.ts`, `src/services/SearchOpportunityService.ts`, `src/services/lead-conversion.ts`, `src/lib/prisma.ts`, `src/components/EchoThreadSearch.tsx`, `src/components/invoicing/DocumentEditor.tsx`, `src/app/dashboard/(with-shell)/profile/CompanySettings.tsx`, `src/app/dashboard/DashboardSidebar.tsx`
- Result: Pass
- Notes: Verified with `wsl.exe -d Ubuntu-22.04 sh -lc "cd /home/petere2103/projects/app-invoicing && pnpm run build"`. The build now completes through Prisma generate, Next.js compile, TypeScript, and static page generation.

- Date: 2026-04-14
- Change: Hardened `POST /api/search-opportunities` to normalize bare company website domains before URL validation so production saves do not fail on values like `example.com`.
- Scope: `src/app/api/search-opportunities/route.ts`, `docs/opportunities.md`
- Result: Pass
- Notes: Verified with `wsl.exe -d Ubuntu-22.04 sh -lc "cd /home/petere2103/projects/app-invoicing && pnpm run build"`. The API now accepts plain-domain `companyWebsite` strings and upgrades them to `https://...` before validation/storage.

- Date: 2026-04-30
- Change: Fixed production draft invoice saves by removing pre-generated manual invoice numbers from the server action so draft creates use the same collision-retry allocation path as send/create API writes.
- Scope: `src/app/dashboard/(with-shell)/invoices/new/actions.ts`
- Result: Pass with caveat
- Notes: Code-path validation confirmed the draft server action was bypassing the retry-safe auto-number logic already present in `InvoiceService.createInvoice()`. I also verified the targeted diff. I was not able to run a full in-app production reproduction from this shell because the Windows/WSL tool boundary blocked the usual local lint/runtime command path.

- Date: 2026-04-30
- Change: Refocused the readiness dashboard to report launch readiness instead of total backlog completion by limiting scoring to launch-gate QA sections, pass sign-offs, and the current `Now` bucket.
- Scope: `src/lib/readiness.ts`, `src/app/dashboard/(with-shell)/readiness/page.tsx`, `src/app/dashboard/(with-shell)/readiness/ReadinessDashboardClient.tsx`
- Result: Pass with caveat
- Notes: Verified the updated scoring math separately against the tracker files; the narrowed model now resolves to `52% / Release Candidate` instead of backlog-weighted beta scoring. A direct `tsx` runtime import check from WSL hit a loader/export mismatch, so validation here was limited to diff review plus external score recalculation rather than a full app route render.

- Date: 2026-04-30
- Change: Added explicit Playwright video-capture controls so E2E runs can record full `.webm` artifacts on demand instead of only retaining failure videos.
- Scope: `playwright.config.ts`, `package.json`, `scripts/run-playwright.mjs`, `docs/TEST-PROCEDURES.md`
- Result: Pass
- Notes: Verified with `node scripts/run-playwright.mjs --help` and package-script inspection. Default test runs still use `retain-on-failure`; `pnpm test:e2e:video` and `pnpm test:e2e:smoke:video` now force video mode `on`.

- Date: 2026-04-30
- Change: Added a dedicated Playwright demo spec for `login -> create draft invoice`, with matching `@demo` package scripts for normal and video-recorded runs.
- Scope: `e2e/demo-login-create-draft-invoice.spec.ts`, `package.json`, `docs/TEST-PROCEDURES.md`
- Result: Pass
- Notes: Verified discovery with `playwright test --list --grep @demo`. The new commands are `pnpm test:e2e:demo` and `pnpm test:e2e:demo:video`.

- Date: 2026-04-30
- Change: Added a dedicated local E2E account (`Jordan Lee` / `Northwind Studio QA`) and wired Playwright to load `E2E_EMAIL` / `E2E_PASSWORD` from `.env.local` automatically.
- Scope: `.env.local`, `playwright.config.ts`, `docs/TEST-PROCEDURES.md`, local `User` / `Company` records in `clientwave_dev`
- Result: Pass with caveat
- Notes: The account was created directly in local Postgres and linked to a dedicated company. A demo video run using the new credentials produced at least one failure artifact earlier, but the follow-up long-running video pass got stuck in the local WSL/Playwright process layer before clean completion, so the credentials/setup are verified more strongly than the final video export lifecycle.

- Date: 2026-05-04
- Change: Renamed the dashboard Quick Actions label from `Opportunity Search` to `Opportunities` while keeping the same deep link into `/dashboard/opportunities?mode=search`.
- Scope: `src/components/QuickActions.tsx`, `docs/QA-CHECKLIST.md`
- Result: Pass
- Notes: Copy-only dashboard polish change. Verification was limited to targeted source inspection/diff review; no build or browser smoke run was needed for this label update.

- Date: 2026-05-04
- Change: Fixed the invoice-list send action so unsent drafts send immediately as an original send, while already-sent invoices keep the resend/reminder modal and tooltip wording.
- Scope: `src/components/ResendButton.tsx`, `src/app/dashboard/(with-shell)/invoices/page.tsx`, `docs/QA-CHECKLIST.md`
- Result: Pass
- Notes: Verified with targeted TypeScript-safe prop wiring and behavior review. Expected UX is now state-based: drafts show `Send invoice` behavior; sent invoices preserve the resend flow.

- Date: 2026-05-04
- Change: Simplified invoice editor/status language so invoice creation uses `Save Without Sending`, and invoice status UI now prefers `Not Sent` / `Sent` / `Paid` style labels over `Draft` / `Unpaid`.
- Scope: `src/components/invoicing/DocumentEditor.tsx`, `src/app/dashboard/(with-shell)/invoices/new/page.tsx`, `src/app/dashboard/(with-shell)/invoices/recurring-new/page.tsx`, `src/app/dashboard/(with-shell)/invoices/page.tsx`, `src/app/dashboard/(with-shell)/invoices/[id]/page.tsx`, `docs/invoices.md`
- Result: Pass
- Notes: Backend invoice enums were intentionally left unchanged for billing safety; this is a presentation-layer simplification only.

- Date: 2026-05-04
- Change: Moved invoice edit-mode initial-value loading to the server page so `Edit` no longer depends on a client-side bootstrap fetch to `/api/invoices/{id}`.
- Scope: `src/app/dashboard/(with-shell)/invoices/new/page.tsx`, `src/app/dashboard/(with-shell)/invoices/new/CreateInvoiceEditorClient.tsx`, `docs/QA-CHECKLIST.md`
- Result: Pass
- Notes: The client editor now receives preloaded `initialValues` for edit mode and only uses the API route for save/update, which removes the failing load hop.

- Date: 2026-05-04
- Change: Hid voided invoices from all client-facing portal/public invoice surfaces by excluding `VOID` records from the client portal invoice list and public short-code view/PDF routes.
- Scope: `src/app/client/[token]/page.tsx`, `src/app/p/[slug]/view/page.tsx`, `src/app/p/[slug]/pdf/route.tsx`, `docs/QA-CHECKLIST.md`
- Result: Pass
- Notes: Voided invoices remain preserved internally for reporting/audit history, but public clients can no longer see or open them.

- Date: 2026-05-04
- Change: Fixed client portal invoice quick actions to key off actual invoice existence instead of short-code availability, added query-driven tab deep links, and exposed `Pay online` on invoice cards independently from public view/PDF links.
- Scope: `src/app/client/[token]/page.tsx`, `src/app/client/[token]/ClientPortalTabs.tsx`, `docs/QA-CHECKLIST.md`
- Result: Pass
- Notes: Invoices without public short-codes no longer make the portal claim there are no invoices, and payable invoices still expose a payment action.

- Date: 2026-05-05
- Change: Made public invoice links consistent by assigning `shortCode` at invoice creation time and backfilling missing short-codes for older non-void invoices when the dashboard invoice pages load.
- Scope: `src/services/InvoiceService.ts`, `src/app/dashboard/(with-shell)/invoices/page.tsx`, `src/app/dashboard/(with-shell)/invoices/[id]/page.tsx`, `docs/QA-CHECKLIST.md`
- Result: Pass
- Notes: This is intentionally limited to non-void invoices. Public invoice actions should now appear consistently without requiring a resend/update to create the link.

- Date: 2026-05-05
- Change: Extended public invoice short-code backfill to the client portal so older invoices also regain `View details` and `Download PDF` actions there.
- Scope: `src/app/client/[token]/page.tsx`, `docs/invoices.md`, `docs/QA-CHECKLIST.md`
- Result: Pass
- Notes: The portal now assigns missing short-codes for existing non-void invoices before rendering invoice/document quick actions.

- Date: 2026-05-05
- Change: Hardened invoice edit-mode load/save paths against missing `RecurringInvoice.stripeFeeResponsibility` columns so production invoice edits do not hard-crash during partial rollout states.
- Scope: `src/app/dashboard/(with-shell)/invoices/new/page.tsx`, `src/app/api/invoices/[id]/route.ts`, `docs/QA-CHECKLIST.md`
- Result: Pass
- Notes: Verified with `pnpm exec tsc --noEmit --pretty false`. This is a compatibility fallback, not a substitute for applying the recurring fee responsibility migration in production.

- Date: 2026-05-05
- Change: Exposed the existing paid-date editor on paid invoice list rows and invoice detail pages, and simplified it to a date-only edit control.
- Scope: `src/components/invoices/InvoicePaidDateEditor.tsx`, `src/app/dashboard/(with-shell)/invoices/page.tsx`, `src/app/dashboard/(with-shell)/invoices/[id]/page.tsx`, `docs/invoices.md`, `docs/QA-CHECKLIST.md`
- Result: Pass
- Notes: Verified with `pnpm exec tsc --noEmit --pretty false`. This updates invoice `paidAt` only; payment-record rows remain separate history.

- Date: 2026-05-05
- Change: Fixed stale paid-date rendering in PDFs/public invoice surfaces by switching them to `paidAt` and regenerating the stored official invoice PDF after paid-date edits.
- Scope: `src/components/InvoicePDF.tsx`, `src/app/p/[slug]/view/page.tsx`, `src/app/client/[token]/page.tsx`, `src/app/api/payments/config/route.ts`, `src/app/api/invoices/[id]/paid-date/route.ts`, `docs/invoices.md`, `docs/QA-CHECKLIST.md`
- Result: Pass
- Notes: Verified with `pnpm exec tsc --noEmit --pretty false`. Legacy invoices without `paidAt` still fall back to `updatedAt` where needed.

- Date: 2026-05-05
- Change: Simplified paid invoice PDF headers so they omit the separate issue-date row and show only `Paid on`.
- Scope: `src/components/InvoicePDF.tsx`, `docs/invoices.md`, `docs/QA-CHECKLIST.md`
- Result: Pass
- Notes: Verified with `pnpm exec tsc --noEmit --pretty false`. This affects shared invoice PDF output, including dashboard/public downloads and emailed PDF attachments.

- Date: 2026-05-05
- Change: Scoped in-browser notification-count persistence by user so new registrations or account switches do not trigger false inherited invoice toasts from a previous session.
- Scope: `src/components/InviteConfirmListener.tsx`, `docs/QA-CHECKLIST.md`
- Result: Pass
- Notes: Verified with `pnpm exec tsc --noEmit --pretty false`. Stored invite/paid/message baselines now use a user-specific sessionStorage key.

- Date: 2026-05-05
- Change: Added the existing `Integrations` panel into onboarding as its own step, placed before scheduling.
- Scope: `src/app/dashboard/(with-shell)/onboarding/OnboardingWizard.tsx`, `src/app/dashboard/(with-shell)/onboarding/page.tsx`, `docs/overview.md`, `docs/QA-CHECKLIST.md`
- Result: Pass
- Notes: Verified with `pnpm exec tsc --noEmit --pretty false`. Business-capable onboarding now uses `Profile -> Business -> Integrations -> Scheduling`; invite/no-business flow uses `Profile -> Integrations -> Scheduling`.

- Date: 2026-05-07
- Change: Simplified the Products empty state copy by removing the extra helper sentence, changing `No products yet` to `No products`, and relabeling the CTA from `Seed Catalog` to `Add Product`.
- Scope: `src/app/dashboard/(with-shell)/products/page.tsx`, `docs/QA-CHECKLIST.md`
- Result: Pass
- Notes: Static dashboard copy update only. The empty-state CTA still routes to `/dashboard/products/new`.

- Date: 2026-07-21
- Change: Updated the landing-page public booking preview to use `screenshot-booking-public-4.png`.
- Scope: `src/app/page.tsx`, `public/screenshot-booking-public-4.png`, `docs/QA-CHECKLIST.md`
- Result: Pass
- Notes: Verified the versioned image exists in `public/` and the prior `-3.png` reference is no longer present in the landing page source.

- Date: 2026-08-13
- Change: Added separate plan and role controls to the superadmin Sitewide Users table.
- Scope: `src/app/dashboard/(with-shell)/admin/users/*`, `src/app/api/admin/users/[id]/route.ts`, `src/lib/plan.ts`
- Result: Pass
- Notes: TypeScript passes. Verify manually that owner plans change among Free/Pro Trial/Pro, Stripe-managed plans remain disabled, member roles change between User/Admin, and Owner/Superadmin roles remain locked.

- Date: 2026-08-14
- Change: Pinned favicon metadata and browser/PWA theme color to the ClientWave icon and blue brand color across every route.
- Scope: `src/app/layout.tsx`, profile/settings route metadata, `docs/account-setup.md`
- Result: Pass
- Notes: Removed user-logo favicon overrides, confirmed no route-level icon overrides remain, and verified with targeted ESLint plus `pnpm exec tsc --noEmit --pretty false`.

- Date: 2026-08-18
- Change: Applied all committed Prisma migrations to the production Supabase database through the session-pooler migration path.
- Scope: Production database migration history and live-site availability
- Result: Pass
- Notes: Production reports all 21 migrations applied and the canonical live origin `https://clientwave.app` returns HTTP 200.

- Date: 2026-08-18
- Change: Standardized application metadata, generated links, callbacks, webhook guidance, emails, and onboarding documentation on the single canonical origin `https://clientwave.app`.
- Scope: Root metadata, application URL fallbacks, client-facing links, integration documentation
- Result: Pass
- Notes: Repository search confirms there are no remaining `app.clientwave.app` or `www.clientwave.app` application-origin references; service-specific domains such as `api.clientwave.app` remain unchanged.

- Date: 2026-08-18
- Change: Restored invoice titles across preview/public/PDF/detail surfaces, fixed invoice preview/public Notes mapping, and routed authenticated header-logo clicks to Dashboard.
- Scope: Shared document header, invoice editor preview, public invoice view, InvoicePDF, invoice detail, AppHeader
- Result: Pass
- Notes: `tests/invoice-document-preview.test.tsx` passes and verifies entered title/notes with no false fallback; full TypeScript passes. Targeted lint remains blocked by pre-existing explicit-`any` and accessibility findings in the touched legacy invoice files.

- Date: 2026-08-18
- Change: Fixed recurring access so company members inherit an active Pro Trial and added matching server-side enforcement for recurring creation/new enablement.
- Scope: Plan resolution, `/api/auth/me`, invoice create/update APIs, invoice server actions, recurring editor UI
- Result: Pass
- Notes: `tests/plan.test.ts` now covers active inherited trials, expired inherited trials, and invalid trial dates; all four tests and full TypeScript pass.

- Date: 2026-08-18
- Change: Fixed collisions between manual Pro grants in the superadmin Sitewide Users table.
- Scope: Admin user plan API/table, plan resolution, subscription controls, plan regression tests
- Result: Pass
- Notes: Manual grants now use unique per-owner markers while legacy `ALWAYS` grants remain supported. `tests/plan.test.ts` passes all six tests and `pnpm exec tsc --noEmit` passes.

- Date: 2026-11-24
- Change tested: Product selection and saved product links on regular and recurring invoices; explicit updates to future recurring line items.
- Validation performed: 30 automated tests across product values, save/send/edit persistence, recurring generation, editor rendering, existing invoice submission/display, and plan checks; full TypeScript; Prisma schema validation/client generation; lint on new helpers/endpoint/tests. Applied migration `20261124000000_link_invoice_products` to local `localhost:5433/clientwave_dev`; all 22 migrations are current. A rolled-back database transaction verified the product foreign key, recurring JSON persistence, and product deletion preserving invoice text, quantity, price, and tax.
- Result: PASS for automated and local database checks.
- Regressions found: None in the targeted checks. Interactive browser E2E and real email/payment delivery were not exercised.
- Next recommended action: Apply the migration before deploying the updated application, then verify product selection and saving through both invoice flows in the deployed environment. For an existing recurring invoice, confirm the future-line-items checkbox changes the series only when selected; verify custom lines and saved prices still work.

- Date: 2026-11-24
- Change tested: Permanent client/invoice deletion, including converted booking-form clients, all invoice statuses, and company/account-scoped bulk deletion.
- Validation performed: 17 new deletion tests and 30 existing invoice/product/plan tests (47 total); full TypeScript; targeted lint on deletion service, controls, and tests. A real local Prisma transaction verified deletion of a converted booking client, paid invoice, invoice items/payments, portal account, and recurring schedule; preservation/unlinking of the source lead; detaching a related invoice owned by another client; and permanent deletion of a VOID invoice. The transaction rolled back all QA fixtures.
- Result: PASS for targeted automated and local database checks.
- Regressions found: None in the checked flows. Interactive browser E2E, external payment-provider actions, and production deployment were not performed. A pre-existing missing recurring-fee column was restored locally from its already-recorded migration; no new migration is needed for deletion behavior.
- Next recommended action: Deploy the updated app, then verify the client trash confirmation, individual invoice deletion, and Delete all invoices in a test account. Check that company/account scope is correct and that changing list filters does not change the stated bulk-delete scope.

- Date: 2026-11-24
- Change tested: Method-specific Marked Paid labels in desktop/mobile invoice lists and invoice detail.
- Validation performed: 13 invoice-status/display tests pass, including Check, Venmo, Zelle, Cash, custom methods, absent/invalid metadata, failed payment attempts, online payments, and refund/partial-payment labels. Full TypeScript and targeted lint pass. Confirmed list query selects payment metadata and all three display surfaces pass payments to the shared formatter.
- Result: PASS.
- Regressions found: None in the targeted checks. Browser E2E was not run.
- Next recommended action: Deploy and confirm a manually paid test invoice displays its recorded payment method on both the list and detail page. No migration is required.

- Date: 2026-11-25
- Change tested: Replaced the landing page's personal dashboard screenshot with a fictional sample workspace mockup.
- Validation performed: Confirmed the landing page references the versioned SVG and labels it as sample data; reviewed the mockup content for fictional names and figures. No user account or database data was created or changed.
- Result: PASS for static asset and source-reference checks.
- Regressions found: Browser rendering/build could not be run because shell access is unavailable in this environment.
- Next recommended action: Verify the landing-page dashboard image in the deployed/browser build.

- Date: 2026-11-24
- Change tested: Sitewide Users-style bulk selection and permanent deletion on Leads and Clients.
- Validation performed: 33 bulk/permanent-deletion tests pass (including 16 new cases); full TypeScript and targeted lint pass. Real Chromium checks exercised the actual selection component with mocked APIs: mobile/desktop synchronization, select all, clear, selected counts, cancel, failed-request selection retention, retry, pending locks, selected-ID payloads, lead/client confirmations, and scope-change reset. A local Prisma transaction verified two selected clients and their paid invoices/payments/recurring schedules were removed, source leads were retained/unlinked, an unselected client's billing survived, and deleting a lead retained its converted client and invoice. All QA fixtures were rolled back.
- Result: PASS.
- Regressions found: None in targeted checks. Full deployed-app browser E2E and production deployment were not performed. No existing customer data was deleted.
- Next recommended action: Deploy and use disposable test records to check row selection, Select all shown, Clear selection, and Delete selected in My/All lists at desktop/mobile sizes. Confirm that client deletion includes billing records, lead deletion preserves converted clients, and a missing/inaccessible selection rejects the entire batch. No schema migration is required.

- Date: 2026-11-24
- Change tested: Production product-link schema migration for the approved rollout.
- Validation performed: Verified the existing Supabase connection against the live clientwave.app database health endpoint. Production had one pending migration, `20261124000000_link_invoice_products`. Prisma engine connectivity failed, so the reviewed additive SQL and exact SHA-256 migration history entry were applied in a single PostgreSQL transaction over the working session-pooler connection. Verified nullable InvoiceItem.productId, nullable RecurringInvoice.items JSONB, the product foreign key with ON DELETE SET NULL, and finished migration history. Client, invoice, payment, and recurring-schedule counts remained unchanged.
- Result: PASS for production database migration. App deployment remains pending Vercel authentication and completion of the production build.
- Regressions found: No database record-count changes; live database health remains healthy. The updated application has not yet been deployed.
- Next recommended action: Complete Vercel CLI sign-in, deploy the linked app-invoicing project, then verify public health and authentication requirements on new feature routes. No production customer deletion should be used as a smoke test.

- Date: 2026-11-24
- Change tested: Production build for the approved application rollout.
- Validation performed: `pnpm run build` completed successfully, including compilation, TypeScript, all 151 page-generation entries, optimization, and build traces. Initial page-generation timeouts retried successfully. The original device-login session ended without saved credentials; a fresh Vercel sign-in is awaiting the user.
- Result: PASS for production build; application deployment is pending authentication.
- Regressions found: No production-build failures. Production database migration remains verified; current app deployment is unchanged.
- Next recommended action: Complete the fresh Vercel CLI device sign-in, deploy the approved app to the linked production project, and perform live health/authentication smoke checks.

- Date: 2026-11-24
- Change tested: Completed production rollout of product-linked invoices/recurring templates, permanent invoice/client deletion, manual paid-method labels, and Leads/Clients bulk selection/deletion.
- Validation performed: Vercel production deployment `dpl_HwVRJH6zv2eu4C7Y22icUiVGFhwy` is Ready at `https://app-invoicing-aliwrx3er-peichhorsts-projects.vercel.app`, with `https://clientwave.app` confirmed as an alias. Cloud compilation, TypeScript, all 151 generated page entries, and serverless packaging passed. Live smoke checks passed: homepage 200, database health 200 with ok=true, invoice-product endpoint 401, and both selected-client/lead bulk-delete endpoints 401 without authentication. Production product-link migration had already been transactionally applied and verified with unchanged record counts.
- Result: PASS for production deployment, database migration, and non-destructive live smoke checks.
- Regressions found: None in these checks. Authenticated production editing/deletion/payment flows were not exercised; local regression/browser/rollback-only database checks cover the implementation. No production customer records were deleted.
- Next recommended action: Refresh the app to use the new version. Use disposable test records if additional authenticated production UI QA is desired.

- Date: 2026-11-24
- Change tested: Owner/Admin/Superadmin access to Payment Details and hiding that section for unauthorized roles.
- Validation performed: 19 tests pass: shared role policy, company-save authorization/current-company scoping, enabled payment controls for all three management roles, and absent Payment Details/controls/banner for USER/unknown/unset roles. Full TypeScript and targeted lint pass. Production deployment dpl_4GuZAuHQ7GPx5TRSaRKaeYUnpxR2 is Ready with clientwave.app confirmed as an alias. Cloud build/TypeScript/all 151 generated page entries pass. Live GET homepage/database health return 200 and GET company returns 401 without authentication.
- Result: PASS.
- Regressions found: None in targeted tests or read-only live smoke checks. No production payment details were changed. Authenticated production saving was not exercised; role-specific UI/API tests cover the behavior locally.
- Next recommended action: Refresh Settings as a Superadmin to see enabled payment controls; regular users should not see the Payment Details section. No migration is needed.

- Date: 2026-11-24
- Change tested: Product editing, default Stripe fees with per-invoice overrides, unified paid badges/icons, and editable manual paid dates.
- Validation performed: Targeted product form/API/role tests; invoice save/recurring opt-in tests; checkout configuration and mocked Stripe intent precedence tests; paid calendar-date, payment reconciliation, mark-paid API and paid-date authorization tests; badge rendering tests. Actual Chromium interaction verifies product edit payload/redirect and preserved feature text, plus paid-date error/retry/save. TypeScript passes. Local fee migration verifies exact history, completed backfill, unchanged record counts and financial digest.
- Result: PASS for completed local checks; production migration/build pending.
- Regressions found: None in targeted checks. Corrected an old overdue test fixture to use a prior calendar day instead of one minute ago.
- Next recommended action: Apply the reviewed production fee migration, deploy, and run read-only live health/authentication smoke checks. Authenticated production customer changes are excluded from smoke testing.

Repeatable flow: Edit a product price and save; verify existing invoice prices remain. Create an invoice with default fees, another with an opposite override, and confirm preview/checkout agreement. Edit a recurring invoice with and without future-series opt-in. Mark a disposable invoice paid by Check with a past date, then edit that date; confirm its green method badge and synchronized manual payment date. Repeat list checks on mobile and desktop.

- Date: 2026-11-24
- Change tested: Production rollout of product editing, invoice fee defaults/overrides, paid badges/icons, and editable paid dates.
- Validation performed: 98 targeted tests PASS, full TypeScript PASS, targeted ESLint PASS, Chromium product-edit and paid-date error/retry/save flows PASS. Production migration completed with exact checksummed history, all existing invoice fee choices backfilled, and unchanged counts/financial digest. Vercel deployment dpl_5VjpiVjNHM4NQnRagfccGQDcSFAE is Ready with clientwave.app and www.clientwave.app aliases. Cloud compilation, TypeScript, all 151 page entries and packaging passed. Live homepage and database health 200/ok=true; invoice-products 401; canonical www paid-date PATCH and mark-paid POST 401 without authentication. Bare-domain mutation requests redirect to www (307).
- Result: PASS.
- Regressions found: None in targeted validation or non-destructive production smoke checks. Authenticated production customer editing/payment flows were not exercised; tests and browser harness use mocked requests.
- Next recommended action: Refresh the app. Choose Paid date when marking paid, or Edit paid date afterward. Product edits are under Products; invoice fee overrides are available in every invoice editor.

- Date: 2026-11-24
- Change tested: Simplified product create/edit forms with decimal price masking.
- Validation performed: 29 product helper/editor/API tests PASS; full TypeScript PASS. Actual Chromium edit flow confirms Price shows 19.95 for 1995 stored cents, accepts pasted $1,234.5 and formats 1234.50 on blur, submits 123450 cents, and preserves hidden currency/slug/tags/features. Currency/slug/tags/features inputs are absent; one-time interval is absent.
- Result: PASS for local checks; deployment pending.
- Regressions found: None. No data migration required.
- Next recommended action: Deploy and verify live app health. New products default to USD with generated slugs; existing hidden values remain intact.

- Date: 2026-11-24
- Change tested: Production simplified product form rollout.
- Validation performed: Vercel dpl_HGrEYwt5KXDwg1k7pSzWKvyHBBuy is Ready at app-invoicing-896oh9ygi-peichhorsts-projects.vercel.app, aliased to www.clientwave.app. Cloud compilation/TypeScript/all 151 page entries/packaging pass. Local product tests (29), TypeScript, and Chromium price/preserved-hidden-values flow pass.
- Result: PASS for deployment and build.
- Regressions found: None in targeted checks; no database migration or customer changes.
- Next recommended action: Refresh Products to see the simplified editor.

- Date: 2026-11-24
- Change tested: Invoice type first, compatible product/custom-item entry, quantity counters/shared cadence, and recurring sidebar highlighting.
- Validation performed: 80 targeted tests PASS (catalog metadata/auth, compatibility/cadence, draft/send/edit enforcement, saved snapshots, fee regressions, product editor, navigation ownership). Chromium actual DocumentEditor flows PASS for empty catalog, one-time/subscription filtering, blocked type switch, custom conversion, first-product schedule, matching additional products, duplicate-product quantity increments, mobile forced-recurring saves, and Free plan gating. TypeScript verification underway.
- Result: PASS for targeted tests/browser flows; final checks and production deployment pending.
- Regressions found: No targeted regression. Unsupported product interval counts are excluded rather than mapped incorrectly.
- Next recommended action: Finish TypeScript, deploy, verify live health/auth. Repeat with a disposable invoice: choose Recurring, add monthly product twice, confirm quantity 2/monthly cadence, add custom item, save without sending. Empty catalogs must show no Add product. Recurring creation must highlight Recurring Payments only.

- Date: 2026-11-24
- Change tested: Final cadence handling and subscription product interval menu.
- Validation performed: 88 targeted tests PASS, TypeScript PASS, Chromium product/custom/quantity/type/cadence/mobile flows PASS. Added regression checks for quarterly advancement, month-end clamping, leap years, ISO Sunday, and explicit future-series cadence changes. Product interval labels now Day/Week/Month/Year and no One-time interval option. Targeted lint pending completion.
- Result: PASS for completed checks; final deployment pending.
- Regressions found: Final review identified missing quarterly advancement in the prior recurring generator and a missing series-cadence update when applying edited product settings. Both corrected and covered by tests.
- Next recommended action: Deploy final adjustments and verify Ready/live health. Existing schedules are changed only by explicit future-series opt-in.

- Date: 2026-11-24
- Change tested: Final production compatible-product flow, recurring navigation, subscription interval labels, and cadence fixes.
- Validation performed: 88 targeted tests, TypeScript, targeted ESLint and Chromium desktop/mobile editor flows PASS. Vercel dpl_B7BpTTHgBxxGjX8F9wmKMzUeQNn4 is Ready, clientwave.app/www.clientwave.app aliases verified. Cloud compile/TypeScript/all 151 page entries and packaging PASS. Live read-only checks: homepage 200; database health 200/ok=true; invoice-products 401 and admin-products 403 without authentication. No customer records created or changed during production checks.
- Result: PASS.
- Regressions found: None in targeted checks. Authenticated production edits were not exercised; browser requests used mocks. Unsupported subscription interval counts remain excluded from product selection.
- Next recommended action: Refresh the app. Product interval choices are Day/Week/Month/Year; recurring creation highlights Recurring Payments. No migration needed.

- Date: 2026-11-24
- Change tested: Client-first invoice layout and dedicated recurring-page controls.
- Validation performed: Six editor render tests PASS, including client selector before billing on both invoice forms, absence of invoice-type radios on dedicated recurring creation, fixed Recurring invoice label before line items, and retained type choices on the general form.
- Result: PASS for targeted checks; TypeScript/build/deployment in progress.
- Regressions found: None in targeted checks. Billing state and save payload logic unchanged.
- Next recommended action: Finish deployment and verify live health; refresh the recurring page to see client details first and schedule controls afterward.

- Final rollout: PASS. Deployment dpl_F5kNA3XMfrKGj57tGerzMD3punDj is Ready on www.clientwave.app. Six editor tests, TypeScript, cloud compilation/all 151 page entries, and live homepage/database health checks pass. Client-first order and dedicated recurring page without type radios deployed; authenticated production forms were not exercised.

- Date: 2026-11-24
- Change tested: Redesigned Invoice Summary with a dedicated Expected Total column.
- Validation performed: Actual Chromium rendering with the real reporting hook and compiled application CSS confirms four desktop columns, mobile stacking/no horizontal overflow, correct paid-plus-unpaid total ($18,350 + $7,150 = $25,500), zero totals, and failed-request Retry recovery. Desktop/mobile screenshots visually inspected. TypeScript PASS. Reporting queries and formulas unchanged.
- Result: PASS for local validation; lint/deployment pending.
- Regressions found: None in tested states. No billing data or database schema changes.
- Next recommended action: Deploy, verify production health, refresh the invoice list to view the four-column summary.

- Final Invoice Summary rollout: PASS. Deployment dpl_HbaSivEQ4GXgJCZjK883X66fsqja Ready on www.clientwave.app. Targeted lint and TypeScript pass; cloud compilation/TypeScript/all 151 page entries pass. Live homepage/database health pass. Desktop/mobile visuals and populated/zero/error-retry states verified in Chromium with mocked reporting responses; authenticated production financial data was not exercised or changed.

- Date: 2026-11-24
- Change tested: Paid/unpaid percentage badges and View Reporting link in Invoice Summary.
- Validation performed: Rendered actual component with mocked reporting hook: 75/25 split, one-third/two-thirds rounding, empty totals, and fully paid amounts; confirms percentages use amounts despite different invoice counts, with no NaN/Infinity. Header link targets /dashboard/reporting and old subtitle is absent.
- Result: PASS for rendering checks; deployment pending.
- Regressions found: None. Summary amounts/reporting API unchanged.
- Next recommended action: Finish TypeScript/lint and deploy the combined percentage/link update.

- Included label-only correction: paid-date action now reads Change date in the shared editor used by invoice list/detail; date-save logic unchanged.

- Date: 2026-11-24
- Change tested: All-time Total Revenue Since date context, percentage badges, View Reporting, and Change date label.
- Validation performed: Chromium with actual data hooks and mocked APIs verifies the company-scoped Home revenue endpoint, earliest revenue date display, separate all-time ($12,500) and expected ($1,000) figures, 75%/25% amount shares despite differing counts, Reporting href, no-paid-invoices state, and independent revenue-request failure/retry while summary stays visible. TypeScript and targeted lint PASS. Label-only Change date confirmed in shared paid-date editor.
- Result: PASS locally; final production rollout pending.
- Regressions found: None in tested flows; existing revenue and reporting endpoints unchanged.
- Next recommended action: Deploy final combined changes and verify live health/authentication.

- Final combined rollout: PASS. Deployment dpl_GUtW99K49ti4SLUrQ2zYR9eBYJPt Ready on www.clientwave.app. Cloud compilation/TypeScript/all 151 page entries, local TypeScript/lint, rendered percentage/link checks, and Chromium revenue/empty/error-retry flows pass. Live homepage/database health 200/ok=true; company revenue endpoint rejects unauthenticated requests with 403. No customer records changed. Authenticated production revenue values were not exercised.

- Date: 2026-11-24
- Change tested: Sitewide Users left-column bulk selection, Role filter, Paid Subscription column and Phone column.
- Validation performed: Ten billing-label/page-mapping/auth tests PASS; Chromium with real table and compiled CSS confirms leftmost header/row checkboxes, select-all and indeterminate state, hidden selection cleared on filter change, owner cascade warning/Cancel, only filtered selected ID sent to mocked DELETE endpoint, pending filter/selection controls disabled, mobile parity, Stripe Pro/manual/trial labels and telephone link. TypeScript correction in a test fixture is being rechecked.
- Result: PASS for tests/browser flows; final TypeScript/deployment pending.
- Regressions found: None in targeted flows. Stored workspace owner billing takes precedence over stale personal Stripe links. No real users deleted.
- Next recommended action: Finish TypeScript/lint, deploy and verify unauthenticated management access remains blocked.

- Final Sitewide Users rollout: PASS. dpl_346YHGPgWM3gbdxoameDZEhFGAc7 Ready on www.clientwave.app. Ten billing/page mapping/role guard tests, TypeScript, targeted lint, actual Chromium filter/select-all/indeterminate/mobile/phone/confirmation/mock-delete checks and cloud build/all 151 page entries pass. Live homepage and database health pass. No real users deleted; authenticated production management was not exercised.

- Date: 2026-11-24
- Change tested: General scheduling foundation hardening, in progress.
- Validation performed: 31 tests PASS for workspace booking authorization, session-owned Google connect/disconnect, forged/expired/cross-account OAuth state, exact duration/buffer/local-date validation, past/off-grid/DST-fold rejection, fail-closed Google busy checks, locked conflict detection before lead writes, and customer HTML escaping in confirmation emails. Booking creation and admin rescheduling now use stable per-host PostgreSQL transaction locks; real concurrency validation pending. Working-hour saves validate before an atomic update.
- Result: PASS for completed targeted checks; full team scheduling scope and release QA remain in progress.
- Regressions found: Audit identified cross-workspace management and caller-supplied Google identity; fixed locally. No production changes deployed for this scope yet.
- Next recommended action: Finish real database concurrency/route validation and continue dated exceptions/team booking modes, lifecycle/reminders, payments, two-way sync, widgets and reporting. Do not label the overall scope production-ready yet.


- Date: 2026-11-24
- Change tested: Scheduling audit/foundation, team availability rules, authenticated Google push and scheduler entry points.
- Validation performed: 60 targeted tests across 12 files PASS; TypeScript PASS. Includes exact channel/resource/token/expiry verification, fail-closed cron authorization, member selection, participant conflicts, collective availability, buffers, dated hours, DST, intake and existing Stripe-fee/paid-date regressions. Previous isolated PostgreSQL reservation contention check PASS.
- Result: PASS for these checks; overall scheduling release remains IN PROGRESS.
- Regressions found: No regressions in tested flows. Full payment-hold, job-delivery and calendar synchronization integration is unverified; staff/public team screens and reporting remain unfinished.
- Next recommended action: Complete shared booking UI/lifecycle and incremental Google synchronization, run isolated integration/browser QA, configure scheduler/management secrets, and review production migration/deployment. No scheduling rollout has occurred.


- Date: 2026-11-24
- Change tested: Invoice item labels, empty new-invoice state and Plus icons.
- Validation performed: 25 existing editor/product/compatibility tests PASS, including no default description field on new one-time/recurring forms. TypeScript PASS. Saved-item hydration retained; invoice item minimum remains enforced by schema and now has a visible section error.
- Result: PASS for targeted local checks.
- Regressions found: None in tested flows. Browser interaction and production deployment not performed.
- Next recommended action: Review local invoice editor; release separately from unfinished scheduling work or after its release gates pass.

- Lint limitation: targeted ESLint reports six existing no-explicit-any violations in DocumentEditor (config/form typing and error handling); this change adds none. Tests and TypeScript pass; lint is not clean.

- Invoice editor production rollout: PASS. dpl_4uib3n8bxoyDBsbRXyWPbWXw8dZi Ready and aliased to www.clientwave.app. Cloud compilation/TypeScript/151 pages passed; homepage 200, DB health 200/ok and unauthenticated product API 401. Release source manifest differs from previous production only in the editor, existing editor test and two docs. No scheduling or schema changes deployed. Authenticated live editor interaction was not exercised.


- Date: 2026-11-24
- Change tested: Subscription-controlled recurring schedule summary.
- Validation performed: Chromium renders the real editor against mocked APIs; checks manual weekly schedule switches to monthly on product choice, interval/day controls disappear, annual product is excluded, added line item saves on the monthly schedule, final-product removal restores controls, and an existing monthly invoice stays monthly after its catalog product changes to yearly. No browser errors; no actual invoices sent.
- Result: PASS for browser checks; TypeScript/regression checks pending.
- Regressions found: None in tested flows.
- Next recommended action: Complete regression validation; preserve this change in the upcoming authorized scheduling release.


- Date: 2026-11-24
- Change tested: Complete team scheduling implementation and subscription-controlled invoice cadence.
- Validation performed: 246 targeted tests across scheduling/billing/products/deletion/permissions PASS, with additional first-Google-sync and signed-cron checks PASS. Six isolated local PostgreSQL tests PASS for concurrent round robin, collective reservations/exceptions, idempotent invoice holds, verified/late payments, cancellation, concurrent job claims and aged-reminder retry. External fetch is blocked during DB QA. Chromium real-component/mocked-API public/member/intake/payment handoff/confirmation/cancellation/staff/collective/embed/hours/reports/mobile checks and visual review PASS. Invoice summary browser checks preserve cadence after catalog edits and restore controls after final product removal. Targeted new-source ESLint and TypeScript PASS; final release recheck pending.
- Result: PASS for completed checks; production application rollout remains in progress.
- Regressions found: Retry timestamp initially used job creation rather than first delivery attempt; fixed with a firstAttemptAt column and regression test. Initial Google adoption now cannot rewrite saved appointment times. Scheduler queue permission gates rolled back two preparation attempts; final signed-request design avoids exposing the bearer credential.
- Next recommended action: Finish release-source review, cloud build, production alias/health/private API checks, activate and verify the minute scheduler, then update final rollout status. Real customer charges/emails or real calendar edits are not used as smoke tests.


- Final scheduling production rollout: PASS (2026-11-24). Deployment dpl_3ZsycnfbHEemS6CkokVUiiq9tq3L Ready/promoted to www.clientwave.app. 266 targeted checks passed, including seven isolated database lifecycle flows, 11 inbound Google sync checks, three connection/reconnect checks and four outbound create/update/delete/retry checks. Cloud compilation/TypeScript/159 page entries PASS; Chromium desktop/mobile functional checks and visual review PASS.
- Live validation: homepage/DB health 200/ok; scheduling/event/reporting APIs, Google initiation and both cron routes reject unauthenticated access with 401; invalid public/manage requests return 404; widget 200. Supabase minute cron active with repeated succeeded runs; signed maintenance HTTP 200; three connected Google accounts synced, zero errors.
- Data protection: eight additive migrations applied; invoice/line/booking digests unchanged. Legacy Booking RLS enabled after metadata review; anonymous database-role read returns zero rows, server read retains original rows. No customer test bookings, live charges or retrospective customer confirmations were created. Real provider event edits/charges are covered with mocks; the live Google incremental read/scheduler path was verified.
- Subscription invoice schedule change: read-only source-product summary is live, with line items explicitly sharing the saved cadence. Existing catalog edits do not rewrite a saved invoice schedule.
- Reproduction: run `RUN_SCHEDULING_DB_TESTS=1 pnpm exec vitest run tests/team-scheduling-db.test.ts` only against the guarded localhost:5433 development database. Browser flow harness: `node scripts/verify-team-scheduling-ui.mjs`.
- Next recommended action: Create the business’s desired booking pages, verify each host’s working hours and share or embed the resulting links. No engineering rollout remains pending.


- Date: 2026-11-25
- Change tested: Automatic Pro trial expiry, registration-date fallback and accurate sitewide labels.
- Validation performed: 52 targeted plan/admin/invoice/recurring/cron checks PASS; isolated local DB expiry test PASS for old/dirty/missing trial dates, active trials, paid/manual grants, idempotency and preservation of five existing clients and account roles. TypeScript and targeted ESLint PASS; production cloud compilation/TypeScript/159 page entries PASS.
- Result: PASS; deployment dpl_B5AT5j2EnXJ6KLUqc4tBbgDyjy9C READY and canonical www.clientwave.app alias verified.
- Regressions found: Old expiry ran only on authentication; raw admin labels stayed Pro Trial. Legacy blank deadlines and whitespace labels were not normalized consistently. Login-time client archival could affect the wrong workspace when a member’s personal trial expired; expiry now never archives customers.
- Live validation: signed minute maintenance returned HTTP 200, corrected six overdue trials, and subsequent run scanned/expired zero. Zero overdue trials remain; tiers FREE 9 / PRO 1 / PRO_TRIAL 73. All 36 clients remain unarchived and all 15 invoices remain. Ramsey remains an OWNER account; his expired legacy trial is Free, independently of his exclusion from spam cleanup. Homepage/DB health 200; unauthenticated session and maintenance endpoints 401.
- Next recommended action: Review suspected registration abuse separately; no accounts have been suspended or deleted.


- Date: 2026-11-25
- Change tested: Single Sitewide Users Plan column with Subscribed/Manual badges and trial dates.
- Validation performed: 29 targeted tests PASS, including rendered desktop/mobile markup, manual-grant PATCH without Stripe, protection of Stripe-managed plans, Superadmin-only grants, expired trials and permanent manual grants. TypeScript PASS.
- Result: PASS locally; this UI update is not deployed.
- Regressions found: None. Existing manual grants remain permanent and clear old trial deadlines.
- Next recommended action: Deploy the narrow UI update when requested.

- 2026-11-25: Deployed single Sitewide Users Plan column and Account confirmation labels as dpl_3bwJqhCiZnZUt5NF5S7WV8eqYqkr (READY, www.clientwave.app). Confirmed/Unconfirmed now applies to Owners too; role stays separate. Subscribed/Manual badges, No expiration and trial dates retained. 30 targeted tests, TypeScript and production compilation/159 page entries PASS; homepage/DB health 200 and unauthenticated auth/cron 401. No schema, billing API or account-data changes.

- 2026-11-25: Sitewide Users inheritance-label removal: PASS, three rendered table tests covering single Plan column, owner confirmation and absent inheritance labels. Desktop/mobile share the updated rendering; entitlement logic unchanged. Local only.


- Date: 2026-11-25
- Change tested: Account confirmation column placement and required email/Google proof before workspace access.
- Validation performed: 77 targeted tests PASS for signup/login/session enforcement, Google audience/issuer/expiry/verified email/hosted domain checks, administrative-versus-emailed login links, one-time invitations, proof hashing/expiry/account binding/rate limits, email-change reset, existing plan labels and calendar/cron authorization. One guarded localhost:5433 database test PASS for simultaneous verification, one success, revoked old sessions and preserved roles/plan. Chromium real-component checks PASS for explicit confirm action (no proof consumed on page load), expired-link recovery, resend, verified redirect, mobile width, signup and unconfirmed-login handoff. TypeScript and targeted new auth-source ESLint PASS. No real emails, external provider calls or production account mutations used in QA.
- Result: PASS locally; NOT DEPLOYED.
- Regressions found: Existing account confirmation was actually invitation acceptance only; corrected semantics now require legacy unconfirmed users to verify. Unknown old admin login links cannot confer confirmation.
- Next recommended action: Deploy the reviewed confirmation change when authorized; verify actual delivery to an explicitly authorized test mailbox before broad rollout. A separate unauthenticated Stripe onboarding endpoint was identified; automatic approval review blocked changing it as outside this task's scope. No change to that endpoint was made.
- Repeatable flows: `RUN_CONFIRMATION_DB_TESTS=1 pnpm exec vitest run tests/email-verification-db.test.ts` uses guarded localhost:5433 only. `node scripts/verify-confirmation-ui.mjs` exercises mocked-API browser flows without sending mail.


- Date: 2026-11-25
- Change tested: Authorized Stripe onboarding endpoint security.
- Validation performed: 27 focused authentication/verification/onboarding tests PASS, including six Stripe endpoint cases for missing/unconfirmed sessions, cross-account requests (including Superadmin), saved-email use, existing-account reuse and required fields. TypeScript and endpoint ESLint PASS. All Stripe calls mocked.
- Result: PASS locally; not deployed.
- Regressions found: None.
- Next recommended action: Include with the pending confirmation release; no real Stripe accounts or production records were created. The user explicitly authorized this previously out-of-scope fix, resolving the prior approval block.

- 2026-11-25 — Dashboard list layout and pagination. PASS locally. Chromium with 106 fixture users verified next-page navigation, 25/50/100 sizes, page-scoped select-all, role filtering, the optional Company column and secondary actions. At widths of 390, 850 and 1280 pixels there was no horizontal document overflow or independently scrolling list. TypeScript, lint on shared list components, and 35 pagination, selection, navigation and admin tests passed. Browser coverage was on Sitewide Users. Server-rendered lists currently paginate their existing query results for display.

- 2026-11-25 — PASS locally. Six invoice editor rendering checks cover client selection first, Line Items before Billing on the dedicated recurring form, and invoice type before Line Items on the general form.

- 2026-11-25 — PASS locally. Chromium exercised the shared Home and Appointments schedule with current, past and future fixture bookings, including default tab, both sort directions, keyboard tab selection, pagination reset and mobile cards.
- 2026-11-25 — PASS locally. 19 admin/price tests and TypeScript passed. Checked direct subscription ID selection, inherited seats, quantity, cadence, and variable-rate fallback with fixtures.

- 2026-11-25 — PASS. Verified www.clientwave.app points to the ready deployment dpl_B2YugT9PXHEnWDnvU29Ryjjcwtov. Home, email verification and database health returned HTTP 200. Unauthenticated probes of the current-user and scheduling cron endpoints returned HTTP 401.

- 2026-11-25 — PASS locally. TypeScript and 39 focused tests passed, including a PostgreSQL concurrency check and mocked delivery to individual Superadmins. Chromium verified signup inbox and resend, automatic token submission and onboarding redirect, expired-link recovery, paid and refunded invoice alerts, and silent count decreases and cross-account broadcasts. No production email delivery was exercised.

- 2026-11-25 — Production PASS. Verified deployment dpl_Ezg4fMoyygyuB9XFGGZP7hVGxkgb serves www.clientwave.app. Chromium displayed Check your email and Resend email with no email field after signup. The database health endpoint returned 200. Signed-out session and invoice status requests returned 401. The live check used the inbox screen directly, without sending email.

- 2026-11-25 — PASS locally. Thirty targeted checks covered workspace role boundaries, support sessions against PostgreSQL, email confirmation, and Stripe onboarding authorization. Chromium opened the profile menu as a second Superadmin, verified the original address, clicked Switch back, and verified the action disappeared for the restored account. TypeScript passed.

- 2026-11-25 — PASS locally. Chromium exercised the confirmation and role dropdowns on desktop and confirmation editing on mobile. PostgreSQL checks verified manual approval, one notification on retry, independent role changes, revocation of sessions and email links, denial of self-edit and impersonated approval, and handling a stale email address. The targeted authorization, role and UI suites passed 39 tests.

- 2026-11-25 — Readiness report PASS locally. Four report tests and TypeScript passed. Chromium verified desktop and mobile rendering, the first-action link, CSV and JSON contents, and print invocation. The source suites ran 42 cases with 39 passes and three refund failures. The report surfaces the failed check separately from the production database probe and the reported support chat issue.

- 2026-11-25 — PASS locally. Paid-date and receipt checks passed (45 tests and TypeScript). Public and email receipt rendering omitted payment instructions and linked to the generated receipt. Extracted text from actual PDFs confirmed the paid receipt contained its paid date and no Payment Methods section, while the open invoice included the configured payment method. The API rejected online and missing payment records before writing or regenerating PDFs.

- 2026-11-25 — Production release PASS for dpl_5Cco2ZQ3eEoJjxsk6NiQsQ9SDFnF. Confirmed the production alias, homepage and database health. Signed-out requests to the paid-date, confirmation and switch-back endpoints returned 401, 403 and 401 respectively. 82 targeted tests passed before deployment. The release required no schema migration. Three previously identified refund webhook checks remain open.

### Required workspace setup — November 25, 2026

- Open a saved dashboard link as a newly confirmed owner. Verify the redirect to setup, static logo, sign-out button and hidden submit button until a client-facing name is entered.
- Finish setup with only a personal name and verify that the workspace takes that name. Repeat with a Google-provided personal name and a business display name. Verify the booking page shows the business and the host separately. Reopening setup should return to the dashboard.
- Check that a named invitee enters directly and an unnamed invited admin can save only their name. A previously completed workspace should admit its owner.
- Check that a Google-provided name is editable and that signing out during setup ends the session.
- Local automated coverage is in `e2e/workspace-onboarding.spec.ts`. Authentication, confirmation and impersonation regression checks passed (34 tests).

- 2026-11-30: Retried deployment of all latest application changes; Vercel deployment dpl_5SYY6XvNTLNcoogPW5H5fDbZJjg8 is Ready and promoted to www.clientwave.app. Local TypeScript, 27 focused authentication/onboarding/impersonation tests and cloud build (161 pages) PASS. Live homepage and database health returned 200; signed-out session endpoint returned 401. No migrations run. Previously recorded refund webhook failures remain open.

- 2026-11-30: Replayed the provided anonymized support exchange and fixed local chat routing: whole-message greetings, deterministic pricing/ticketing/technical-support replies, role-aware pricing navigation, explicit follow-up questions, and provider network/JSON failure fallback. Updated FAQ/support/API docs and readiness issue with actual root cause; 11 replay/readiness tests and TypeScript PASS. Local fix only; production replay remains pending deployment. No customer messages, billing or account mutations.

- 2026-11-30: Landing page now focuses on web designers/developers and small agencies, publishes checkout-configured Pro pricing beside Free, condenses benefits, labels fictional workflow proof, separates Stripe processing from manually tracked payments and removes unsupported signature/marketing claims. Local Chromium desktop/mobile review, pricing/support regression tests, TypeScript and targeted lint validated. User requested live deployment when finished; rollout in progress.

- 2026-11-30: Landing-page and support fixes deployed Ready as dpl_4zjVfsDZeVDAwfohCpf9aAbsWds3 and promoted to www.clientwave.app. Live Pro price $9.99 USD/month, homepage/DB 200, signed-out session 401, and all six original support questions PASS. 24 local regression tests, TypeScript, lint and desktop/mobile Chromium checks PASS. Readiness support entry now records live evidence; final report update deployment pending. No schema migration or customer data changes.

- 2026-11-30: Final release dpl_9Ltz8pij6DUVZqdNaByaq2i6tctr is Ready and promoted to www.clientwave.app, including landing page, support-chat repair and readiness PASS evidence. Final homepage pricing, DB health ok=true and ticketing API reply checks PASS. All 24 targeted tests/cloud TypeScript/build PASS; no database migrations.

- 2026-11-30: Moved configured trial/monthly pricing beside the main hero CTA and placed Why ClientWave below the hero, with lead-to-cash, own Stripe account and scheduling benefits. Desktop/mobile Chromium checks at 1280/390px PASS for order and overflow; targeted lint PASS. Full pricing cards remain below. Deploying as requested.

- 2026-11-30: Approved hero layout deployed as dpl_BZi57kLDgqPiHcBoPEiMu3Hpt4Nv on www.clientwave.app: configured 30-days-free/monthly-price/cancel line beside trial CTA, Why ClientWave below hero with workflow/own Stripe/scheduling benefits; full pricing cards retained. Desktop/mobile Chromium, lint, cloud TypeScript/build and live content/DB health PASS.

- 2026-11-30: Built the public free invoice generator at /free-invoice-generator with shared preview/PDF/totals, local-only draft/download, validation and homepage links. 29 targeted tests, TypeScript and new-code lint PASS. Anonymous desktop/mobile browser download has no POSTs or page errors; rendered PDF inspected and long two-page content verified. Final saved E2E and deployment pending.

- 2026-11-30: Free public invoice generator COMPLETE locally. 37 targeted unit/regression tests, one saved anonymous Chromium E2E, TypeScript and new-code lint PASS. Verified browser PDF download has no POSTs/page errors; rendered one- and two-page PDFs visually inspected, all values preserved, public PDF rows stay together. Auto-review REJECTED production deployment because explicit approval for the new public tool is required; no deployment occurred. Next: obtain user approval, deploy /free-invoice-generator and verify anonymous production PDF download.

- 2026-11-30: Added fictional name-or-business examples and address placeholders to both sender and client fields in the free invoice generator. Fields remain empty; placeholders are not submitted or included in PDFs. Local-only; public-tool production approval remains pending.

- 2026-11-30: Corrected free invoice field metadata for browser autofill: Company organization, client name, emails and street-address with distinct sender/client sections and stable ids/names. Fictional placeholders remain hints; no saved workspace data is fetched. Local only, deployment approval still pending.

- 2026-11-30: Moved the free invoice generator Download PDF button and validation/download feedback below Live preview, before signup, using the explicit form attribute to retain native form validation. Local change; public tool deployment approval remains pending.

- 2026-11-30: Free generator now has structured sender/client addresses with country/state suggestions and manual entry, formatted consistently in preview/PDF. Removed the extra ClientWave link, free-tool tagline, draft-transfer sentence and Live preview heading; public Invoice Preview badge is dark with white text. 20 targeted tests, saved anonymous E2E and formatted-address PDF checks PASS before final badge recheck; new-code lint PASS. Local-only public tool, deployment approval pending.

### Optional payment details ? 2026-11-30
Change tested: Free generator Venmo/Zelle/check/custom options; custom instructions in active owner setup and Business Settings; conditional check details; requested address input names.
Validation performed: 81 targeted tests, anonymous Chromium E2E, real-component browser fixtures for settings and both onboarding variants, local-only migration plus rolled-back save/clear database fixture, TypeScript, new-code lint, and actual PDF text/visual checks.
Result: PASS locally. Selected methods and custom instructions appear in preview/PDF; unchecked details are omitted; disabled workspace setting saves null; unauthorized roles rejected; paid receipts omit instructions; free PDF uses no external QR requests.
Regressions found: Corrected textarea label behavior for restored text; updated existing permissions assertions for hydration-disabled SSR controls and current check label.
Next recommended action: Obtain explicit approval for the new public tool, apply production migration before code rollout, deploy and run live anonymous PDF/settings smoke checks. No production changes made.

- 2026-11-30: Deployed the single-column free invoice generator plus completed optional payment instructions/settings as dpl_G1uMk1oJnKozVHKnAMqGEVi6WQos (Ready, promoted to www.clientwave.app). Production migration 20261130000000_add_custom_payment_instructions verified. Cloud compilation/TypeScript/162 pages PASS; live anonymous desktop/mobile form->preview->download order and real PDF contents PASS with no app write requests/page errors. Database health 200/ok=true and signed-out session/company 401 PASS. All 81 targeted local regressions, anonymous E2E and settings/onboarding fixture checks PASS. No customer/business records were read or changed by migration/smoke checks; no emails or payments sent.

### Local Google sign-in button

- PASS (local): ESLint passed for AuthPageClient.tsx and the /login route returned HTTP 200.
- Pending: Open /login in Chrome, select Google's rendered button, complete account selection, and confirm the account lands in the local workspace or on the email verification screen when required.

### Automatic invoice numbering

- PASS (local PostgreSQL): The draft save action generated consecutive numbers above the highest existing numeric invoice number, handled two simultaneous saves, and rejected a duplicate custom number.
- Validation command: `RUN_INVOICE_DB_TESTS=1 pnpm exec vitest run tests/invoice-numbering-db.test.ts tests/invoice-product-persistence.test.ts`
- PASS (local PostgreSQL): A signed proposal and signed contract converted concurrently after regular draft saves, received distinct numbers from the shared sequence, and updated their source records.
- PASS (local PostgreSQL): Regular New Invoice saves succeeded with a fixture that occupies all five candidates issued by the former count-based allocator. Automatic retries advance past a rejected number.
- Verify invoice conversion routes with the TypeScript type check before deploying. The contract route selects the invoice ID and number it returns.

### Invoice list action layout

- Open More actions on an active invoice. Confirm the trash button appears beside Email, icon buttons are equally sized, and the Public Invoice link sits below them when available. Click Trash and cancel the confirmation.

### Invoice email buttons

- PASS (local): The mocked outbound invoice email includes both links and the mobile stacking rule. The receipt and invoice email tests passed.

## Invoice check payment layout (2026-12-09)

- Change tested ? The check payment heading, payee, and mailing address appear on separate lines in invoice views.
- Validation performed ? Rendered a check-enabled PDF and verified the heading, payee, and street line occupy consecutive rows. Ran the invoice preview, free invoice, display, and receipt suites.
- Result ? PASS. All 38 targeted tests passed. Browser E2E was not run.
- Regressions found ? None in the targeted checks.

## Invoice editor due date (2026-12-09)

- Change tested ? Default due date, preselected-client creation, and editing an invoice with no saved due date.
- Validation performed ? Rendered the form and live preview with a January 31 issue date and verified February 28 appears in both. Verified that an explicitly undated invoice shows the empty state.
- Result ? PASS. All 18 targeted tests passed. Browser end-to-end validation was not run.
- Regressions found ? None in the targeted checks.
- Manual flow ? Open a new invoice from a client, change the due date, then use **Remove due date** and **Set due date**. Confirm the preview follows each change. Save and reopen the invoice to verify the saved date.

## Multiline invoice descriptions (2026-12-09)

- Change tested ? Line-item descriptions wrap in the editor, and manual line breaks appear in the preview and PDF.
- Validation performed ? Ran 26 targeted tests and inspected the text layout of a generated PDF containing a two-line description.
- Result ? PASS. Browser end-to-end validation was not run.
- Regressions found ? None in the targeted checks.
- Manual flow ? Add a line item in a new invoice, enter a long description with a manual line break, and check the preview. Save and reopen the invoice to confirm both lines remain.

## Invoice payment method layout (2026-12-09)

- Change tested ? Online payment appears first, followed by separate Venmo, Zelle, and Check sections.
- Validation performed ? Ran 48 targeted tests and TypeScript. Generated a PDF with all four options and verified the invoice link, card order, and extra width for Check.
- Result ? PASS. Browser end-to-end testing was not run.
- Regressions found ? None in the targeted checks.
- Manual flow ? Enable all four methods and open an unpaid invoice. Check the preview and public invoice at narrow and wide widths, then open a newly generated PDF. Disable one method and verify its card disappears.

## Invoice line-item column widths (2026-12-09)

- Change tested ? The description can wrap while numeric headers and values remain on one line in the invoice table.
- Validation performed ? Ran 16 targeted invoice display, preview, and receipt tests. Reviewed the wide table rules and the dashboard's narrow card breakpoint.
- Result ? PASS for targeted tests. Browser layout was not verified.
- Regressions found ? None in the targeted checks.
- Manual flow ? Open an invoice with a long multiline description and verify that **Unit Price**, **Tax %**, and **Line Total** fit on one line in the wide dashboard table. Narrow the browser and verify that the item cards retain their labels and description line breaks.

## Invoice, client, and lead row actions (2026-12-09)

- Change tested ? Invoices expose Edit and Send on the row, with occasional actions in the disclosure and Delete at the bottom. Client and lead names open details in the desktop list.
- Validation performed ? Ran TypeScript and 27 focused action, invoice status, receipt, pagination, and paid-date tests.
- Result ? PASS for those checks. The broader refund webhook suite reproduced three previously recorded failures. Browser end-to-end testing was not run.
- Manual flow ? On mobile and desktop, select an invoice number, confirm Edit and Send are visible, open More actions, and cancel the Delete confirmation. Check that a voided invoice shows Restore and that a lead offers conversion on the row.

## Invoice detail send and delete (2026-12-09)

- Change tested ? Send and resend controls on invoice details, with confirmed deletion and return to the invoice list.
- Validation performed ? Ran 29 targeted invoice detail, receipt, list action, creation, and deletion tests.
- Result ? PASS. Browser confirmation, navigation, and email delivery were not exercised.
- Manual flow ? Open a test invoice with an email address and verify Send or Resend is shown. Cancel deletion once and confirm the invoice remains. Confirm deletion on a disposable invoice and verify the invoice list opens.

## Dashboard sidebar link order (2026-12-09)

- Change tested ? Team, Documentation, and Chat appear in that order in the shared desktop and mobile sidebar. Team remains restricted to elevated roles.
- Validation performed ? Ran eight navigation tests and checked the shared sidebar order and role filter.
- Result ? PASS. Browser validation was not run.

## Dashboard counts and invoice scope (2026-12-09)

- Change tested ? Align dashboard counts with default lead, client, and invoice lists. Scope the workspace invoice list, details, and export to the signed-in seller or authorized workspace.
- Validation performed ? Ran 48 targeted tests, including a second-workspace fixture, a platform administrator in the regular invoice list, a workspace administrator without a workspace, and a summary request for a different workspace.
- Result ? PASS locally. Live account assignments and record counts were not checked.
- Manual flow ? Sign in with two separate workspace accounts and compare each dashboard count with its default list. Confirm the workspace invoice list never includes invoices belonging to the other workspace.

## Optional onboarding Payment Details (2026-12-09)

- Change tested ? Owners enter their name first, then save or skip payment instructions. Invited members complete only their own profile.
- Validation performed ? TypeScript and 53 focused onboarding, permissions, and invoice tests passed. Chromium fixture verified Continue, Back with draft retention, Save, Skip with an empty enabled field, and the member-only form.
- Result ? PASS. The fixture uses a mock action; transaction behavior was covered by the server action tests. Authenticated database-backed end-to-end tests were not run.
- Manual flow ? Sign in as a new test owner, enter a client-facing name, and continue. Enable instructions and save, then check Business Settings. Repeat with a fresh test owner and skip payment details.

## Super Admin sidebar section (2026-12-09)

- Verify that Superadmins see a thin divider and the **Super Admin** label above **Users** and **Readiness** in the expanded desktop and mobile sidebar. The collapsed sidebar keeps the divider and accessible link labels.
- Result ? Eight navigation tests passed. Browser appearance was not checked.

## Invoice delivery options (2026-12-09)

- Change tested ? Saved invoice Send and Resend show email and manual delivery options. Manual delivery persists separately from invoice status and the email count.
- Validation performed ? Applied the additive migration to a disposable local database. In Chromium, opened and canceled the dialog, marked an open invoice as sent manually, reloaded the detail and list pages, and confirmed that the invoice stayed Open with a zero email count and zero amount paid. Mocked tests verified successful and failed email delivery and repeated manual submissions.
- Result ? PASS locally. Live email delivery was not exercised.
- Release ? Apply the invoice manual delivery timestamp migration before deploying the app update.

## Website Audits page and report (2026-12-09)

- Change tested ? Opportunities links to a dedicated Website Audits page. Manual audit, saved reports, and Website Search Campaigns are accessible from that page.
- Validation performed ? TypeScript and 11 targeted tests passed. In Chromium against the local workspace, audited a public sample site, opened the findings, verified the saved audit appeared, and checked that the default opportunities list excluded audit records.
- Result ? PASS locally.
- Manual flow ? Audit a company domain, open the saved report, review the evidence for the top findings, and verify any finding in the browser before using it in outreach.
