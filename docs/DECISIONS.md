# Decisions

## 2026-08-18 - Use unique identifiers for manual Pro grants
- Decision: Store each superadmin-granted Pro plan with a unique per-owner non-Stripe subscription marker while continuing to recognize the legacy `ALWAYS` marker.
- Why: `User.stripeSubscriptionId` is unique, so reusing one shared marker prevented more than one workspace from retaining a manual Pro grant.
- Impact:
  - Multiple workspace owners can hold manual Pro simultaneously without collisions.
  - The existing legacy manual grant remains valid.
  - Manually granted plans are identified as administrator-managed and do not expose Stripe cancellation controls.

## 2026-08-18 - Pro Trial receives the same recurring-invoice entitlement as Pro
- Decision: Treat an active Pro Trial (including its existing grace period) as Pro for recurring-invoice creation and automatic recurring-payment setup, including company members who inherit the owner's workspace plan.
- Why: Recurring access was already intended for `PRO_TRIAL` in the editor, but the auth response exposed team members' raw Free tier and write endpoints did not enforce a matching entitlement.
- Impact:
  - Pro Trial owners and members can create recurring schedules consistently.
  - Expired/invalid trials and Free workspaces are blocked in both UI and server write paths.
  - Existing recurring invoices remain editable after downgrade; only newly enabling recurring behavior is blocked.

## 2026-08-18 - Use the apex domain as ClientWave's only application origin
- Decision: Treat `https://clientwave.app` as the canonical application and website origin; do not generate application links with `app.clientwave.app` or `www.clientwave.app`.
- Why: The apex domain is the deployed, working live host, while mixed origins create cookie, OAuth, webhook, metadata, and browser-navigation inconsistencies.
- Impact:
  - Metadata, emails, public links, payment callbacks, webhooks, magic links, and documentation now default to the apex domain.
  - Purpose-specific service domains such as `api.clientwave.app` and email addresses under `@clientwave.app` are unaffected.

## 2026-08-13 - Keep workspace plans separate from authorization roles
- Decision: Give superadmins separate Plan and Role controls in Sitewide Users; only `USER`/`ADMIN` are editable member roles, while `OWNER`/`SUPERADMIN` remain structural roles.
- Why: Pro access is a billing entitlement, not an authorization role. Allowing owner or superadmin reassignment from a simple dropdown could break company ownership or platform access invariants.
- Impact:
  - Workspace owners can be moved among `FREE`, `PRO_TRIAL`, and manually granted `PRO`.
  - Active Stripe-managed plans remain read-only and continue through the billing workflow.
  - Company members inherit the owner's plan and can be switched safely between `USER` and `ADMIN`.

## 2026-07-14 - Website search starts with a dedicated control plane before background discovery
- Decision: Introduce dedicated website-search campaign, candidate, audit-run, audit-page, and audit-issue models plus campaign CRUD/start-cancel screens before wiring any automated discovery or audit workers.
- Why: The repo already had an ad hoc manual website-audit path that saved directly into `SearchOpportunity`, but there is no existing queue framework in the application. Building the persistence and control plane first keeps each later stage restartable and avoids cramming the whole discovery/audit pipeline into `rawPayload`.
- Impact:
  - Campaign lifecycle, progress counters, and future audit evidence now have stable first-class storage instead of depending on `SearchOpportunity`.
  - The current manual website audit can keep working while the automated pipeline is built phase by phase.
  - Queue selection and discovery-provider wiring remain isolated follow-up work instead of being entangled with schema and UI scaffolding.

## 2026-02-26 - Add persistent execution tracker files
- Decision: Introduce `docs/TODO.md`, `docs/DECISIONS.md`, `docs/QA-CHECKLIST.md`, and enforce updates via `AGENTS.md`.
- Why: Session continuity was inconsistent after window/session changes.
- Impact:
  - Better handoff reliability between sessions.
  - Clear source of truth for priorities, QA state, and rationale.
- Follow-up:
  - Keep entries short and date-stamped.
  - Update these files at the end of builder tasks.

## 2026-03-04 - Refund policy excludes Stripe processing fees
- Decision: Enforce service-only refunds in invoice refund API/UI; processing fees are non-refundable.
- Why: Checkout now supports fee pass-through and refunds must preserve fee policy consistency.
- Impact:
  - Refund modal displays the non-refundable fee policy.
  - API caps refundable amount at service paid (`min(invoice.amountPaid, invoice.total) - amountRefunded`).
  - Prevents fee-inclusive fallback captures from inflating refundable balances.

## 2026-03-04 - Invoice client becomes immutable after creation
- Decision: Prevent editing an invoice's `clientId` after initial creation.
- Why: Existing edit API already treated client as immutable, but the UI still allowed changes that silently did not persist.
- Impact:
  - Edit form now locks client selection and shows helper copy explaining why.
  - API now returns a 400 error if a tampered update attempts client reassignment.
  - Removes mismatch between visible form state and saved invoice data.

## 2026-03-06 - Normalize active unpaid invoice status to `OPEN`
- Decision: Use `OPEN` as the canonical active unpaid invoice status across create/send/resend/proposal-complete flows.
- Why: `UNPAID` and `OPEN` were both used for the same business meaning, causing filter and UI inconsistencies.
- Impact:
  - Invoice write paths now set `OPEN` (not `UNPAID`) for active unpaid.
  - Legacy `UNPAID` is still read-compatible during transition.
  - Added DB migration to convert historical `UNPAID` rows to `OPEN`.
  - Invoice list/filter/export now include `OPEN` in unpaid/sent buckets.

## 2026-03-06 - Protect payment/reporting history by voiding invoice deletes
- Decision: Restrict hard-delete to draft invoices with no payments; otherwise transition invoice to `VOID`.
- Why: Hard-deleting sent/paid invoices cascades payment row deletion and corrupts reporting/audit history.
- Impact:
  - Non-draft or payment-linked invoices are now preserved with `VOID` status.
  - Draft-only cleanup remains available via hard delete for non-billed work.
  - UI delete confirmation now explains delete vs void behavior.

## 2026-03-09 - Treat `clientwave-scheduler` as a first-class linked app
- Decision: Officially treat `C:\Users\Peter Eichhorst\clientwave-scheduler` as part of the same product surface and enforce strict API contract/version discipline across both apps.
- Why: Scheduler embed behavior depends on app-invoicing APIs; unversioned payload changes can silently break production widgets.
- Impact:
  - Cross-app changes now require explicit contract checks.
  - Prefer additive/backward-compatible response changes.
  - Breaking changes must use explicit API/payload versioning.

## 2026-03-10 - Default recurring invoices to absorbed processing fees
- Decision: Recurring invoice series now default to `business_absorbs` fee mode, with an explicit per-series override to `client_pays`.
- Why: Subscription/recurring billing should be predictable and fixed by default; company-global fee pass-through can create variable recurring totals and billing friction.
- Impact:
  - Recurring invoice editor now includes a Processing Fee Mode control.
  - Recurring payment checkout/config now resolves fee mode from recurring series first, then company default.
  - One-time invoice fee behavior remains company-configurable.

## 2026-04-01 - Separate EchoThread opportunities from leads
- Decision: Save EchoThread/TheirStack/Jobs/Reddit discovery results as dedicated Opportunity records instead of Leads and expose a new dashboard list with filtering/actions.
- Why: Job postings and other board listings are not outbound people/companies; treating them as Opportunities keeps the CRM semantics accurate and provides richer tracking for sourcing, status, and score metadata.
- Impact:
  - Added a new `SearchOpportunity` model/migration plus service/filters for status, source, remote, compensation, dates, and score.
  - EchoThread search now uses `Save Opportunity`, persists normalized payloads, dedupes by `source+externalId`, and exposes the new `/dashboard/opportunities` list/detail views with quick actions.
  - Added a migration script to backfill job-like leads into the new table, plus docs explaining the workflow.
- Follow-up:
  - Run the migration script on staging, confirm deduping behavior, and add QA steps to the checklist.

## 2026-04-01 - Keep `Contacted`, `Replied`, and `Applied` as separate opportunity stages
- Decision: Add real `CONTACTED` and `REPLIED` statuses for saved opportunities while retaining `APPLIED` as its own stage.
- Why: Saved opportunities now need to cover outbound outreach, inbound responses, and formal job/application workflows, and those actions are not the same thing.
- Impact:
  - Users can mark direct outreach as `Contacted` without mislabeling it as an application.
  - Users can mark inbound responses as `Replied` without implying a full interview stage.
  - Formal submissions still use `Applied`, preserving reporting and workflow clarity.
  - Added a Prisma enum migration and updated the opportunity UI/API to support both statuses.
## 2026-04-01: Opportunities is the single discovery + pipeline surface

- Status: Accepted
- Decision: `ClientWave Search` discovery now lives directly on `/dashboard/opportunities`, and dashboard quick actions deep-link into that page instead of opening a dashboard-only search widget.
- Rationale: Discovery and saved-opportunity management are one workflow. Splitting search onto the dashboard forced users to bounce between two surfaces for search, save, and status tracking.
- Impact: Opportunities becomes the canonical home for finding, saving, and managing contract/job opportunities. The dashboard remains a launch surface rather than a second feature home.

## 2026-04-02 - Keep a neutral company placeholder at signup and require a real business name during onboarding
- Decision: New registrations now create a workspace with the neutral default company name `My Business`, and onboarding blocks completion until the user replaces that placeholder with a real business name.
- Why: Auto-generated names like `emailprefix's Workspace` looked fake and leaked low-quality placeholders into onboarding, settings, invoices, and screenshots.
- Impact:
  - Registration no longer manufactures workspace names from the email prefix.
  - Onboarding step 2 treats `My Business` as an unset placeholder and requires a real business/brand/individual name before completion.
  - Server-side validation rejects onboarding completion attempts that still submit the placeholder value.

## 2026-04-03 - Proposal ownership starts on leads; client means won business
- Decision: Proposals can now be created for either a lead or a client, while invoices remain client-only. When a signed lead-backed proposal is completed or converted to a contract, the lead is automatically converted into a client and the proposal is linked forward to that client without deleting the original lead.
- Why: Calling a prospect a "client" before they accept work was muddying the sales model and funnel semantics. The product should treat `Client` as won business / active customer, not just any contact in the pipeline.
- Impact:
  - Proposal creation supports pre-sale lead records directly.
  - Lead records are preserved for provenance and reporting instead of being deleted on conversion.
  - Completing or converting a signed lead proposal now auto-creates/reuses the client needed for downstream contracts and invoices.
  - Proposal views, notifications, and public signing flows now resolve recipient data from either a lead or a client.

## 2026-04-30 - Draft invoice saves must not pre-allocate invoice numbers
- Decision: Do not generate `invoiceNumber` inside the invoice draft server action; let `InvoiceService.createInvoice()` allocate the number so the existing retry-on-conflict logic stays active.
- Why: The send/create API already used the service-owned auto-number path, but draft saves were passing a manual pre-generated number. In production, that turned any duplicate-number race into an opaque server-action failure instead of a retry-safe create.
- Impact:
  - Standard and recurring draft invoice saves now use the same collision-safe number allocation path as the API route.
  - The draft flow no longer bypasses the March 9 invoice-number conflict fix.
  - Future invoice-number behavior should stay centralized in `InvoiceService` instead of being reimplemented per entry point.

## 2026-04-30 - Readiness scoring should reflect launch gates, not the whole backlog
- Decision: The readiness dashboard now scores launch readiness from launch-gate QA sections, pass sign-offs, and the current `Now` execution bucket instead of folding the entire `Next`/`Later` backlog into the percentage.
- Why: The old score was mixing release validation with roadmap and polish work, which made the report read as "midstream" even when core shipped areas had already been verified.
- Impact:
  - `Opportunity Discovery` and other non-launch backlog areas no longer dilute the headline readiness score.
  - `Next` and `Later` work remain visible in docs, but they do not directly drag down launch readiness.
  - The dashboard copy now explicitly frames the report as launch readiness instead of total project completion.

## 2026-04-30 - Separate Integrations from Scheduling in Settings
- Decision: Move Google account connection out of the Scheduling settings surface into a dedicated `Integrations` tab, and rename the old `Availability` tab to `Scheduling`.
- Why: Google is no longer just a booking-sync concern. It now spans calendar sync and future outbound email routing, so keeping it under scheduling was misleading and too narrow for future integrations like QuickBooks.
- Impact:
  - Settings now has a dedicated home for Google, QuickBooks, and future third-party connections.
  - Booking setup remains focused on scheduling-only controls: share/embed, meeting types, and availability.
  - Google OAuth callbacks now return users to `Settings > Integrations`, while legacy `tab=availability` links still resolve to the renamed `Scheduling` tab.

## 2026-04-30 - Outbound Google sending must be an explicit user preference
- Decision: Persist a user-level `outboundEmailProvider` setting and require `sendEmailForUser()` to honor it, instead of automatically using Gmail whenever Google is connected.
- Why: Calendar sync and outbound email are separate product choices. Users need to keep Google connected for scheduling without being forced into Gmail delivery.
- Impact:
  - Connected users can now choose `ClientWave` or `connected Gmail` in Settings > Integrations.
  - Existing connected users are migrated to `google` so prior behavior does not silently change.
  - Disconnecting Google automatically reverts sending to `clientwave`, preventing a broken or misleading `google` preference from lingering.

## 2026-05-01 - Auth-critical reads must tolerate unapplied user-column migrations
- Decision: Make login, session hydration, and Gmail-send preference reads resilient to missing `User` columns during rollout by using narrow selects and `P2022` fallbacks.
- Why: Production can briefly run newer app code against an older database schema during deploy/migration lag. Full-row `User` reads turned the new `outboundEmailProvider` column into a hard login outage.
- Impact:
  - Login no longer requires the new column to exist before users can authenticate.
  - Session hydration defaults `outboundEmailProvider` to `clientwave` when the column is absent.
  - Email sending falls back to the legacy “connected Google means Gmail” behavior until the migration is applied.

## 2026-05-01 - Production schema changes require same-rollout migration execution
- Decision: Treat every runtime Prisma schema change as incomplete until the production migration (or equivalent manual SQL + `_prisma_migrations` record) has been applied and verified.
- Why: The `outboundEmailProvider` rollout proved that code-only deploys against an older production schema can immediately break login and other critical paths.
- Impact:
  - Schema-changing deploys now require an explicit production migration step, not a “do later” follow-up.
  - If direct DB access is blocked from the current shell, the fallback is manual SQL on the reachable production connection plus migration bookkeeping.
  - Database rollout discipline is now part of the standard production process, especially for `User`, billing, and scheduling models.

## 2026-05-07 - Listings must stay separate from billing Products
- Decision: Introduce a dedicated Listings module built on `InventoryItem` and `Listing`, and keep the existing `Product` model reserved for billing/service catalog workflows.
- Why: Public inventory/classified/auction-style records have a different lifecycle from invoice products. Reusing `Product` would pollute billing semantics and make future marketplace expansion harder to reason about.
- Impact:
  - Listings now have their own dashboard routes, public page route, and public JSON endpoint.
  - `Listing.slug` is the stable public publishing key for future embeds or external distribution.
  - `Product` remains untouched for invoicing-related catalog use, preserving the billing model boundary.

## 2026-07-08 - Billing surfaces must derive payable invoice amounts from line items, not cached header totals
- Decision: When invoice items are available, treat item fields (`quantity`, `unitPrice`, `taxRate`) as the source of truth for displayed and payable invoice totals, and use stored invoice header totals only as a fallback for incomplete/legacy rows without usable items.
- Why: Production exposed invoices where cached `Invoice.subTotal` / `Invoice.total` drifted from the underlying items. Some UI surfaces were recomputing from items while checkout still used the stale header total, which created inconsistent displays and an overcharge risk.
- Impact:
  - Client portal, public invoice view, invoice PDFs, and payment-intent/config pricing now align on the same item-derived base amount.
  - A stale cached invoice header total can no longer make checkout charge more than the current line items imply.
  - Resaving an invoice still repairs the cached header value, but payment safety no longer depends on that manual repair.

## 2026-07-08 - Saving an invoice without emailing it should still create a real payable invoice
- Decision: `Save Without Sending` for invoices and recurring invoices now persists them as finalized `OPEN` invoices with `sentCount = 0`, instead of keeping them in `DRAFT`.
- Why: In this product, “saved” needs to mean a real bill that can appear in reporting, portal, and payment flows. Using `DRAFT` for saved invoices made them non-reportable/non-portal-visible and incorrectly implied they were unfinished rather than simply unsent.
- Impact:
  - Saved-but-unsent invoices are now payable and reportable immediately.
  - UI status labels now distinguish **Draft** (internal/incomplete), **Open** (finalized but unsent), and **Sent** (emailed at least once).
  - Sending later increments `sentCount` and updates the label to **Sent** without changing the payable amount lifecycle.
## 2026-07-13 - Website Audit starts with deterministic homepage checks
- Decision: The first production Website Audit flow uses a server-side homepage fetch plus deterministic scoring for SEO basics, trust signals, contact paths, CTA presence, mobile basics, and HTTPS before any AI-generated critique.
- Why: This keeps the first version fast, explainable, cheap to run, and easy to trust while still producing actionable saved-opportunity data for weak business websites.
- Impact:
  - Manual website audits now save a repeatable score, tags, findings, and notes payload under the dedicated `Website Audit` opportunity source.
  - Re-running the same domain updates the existing saved opportunity instead of creating noisy duplicates.
  - Future AI proposal generation can build on the structured audit payload instead of starting from an opaque free-text summary.

## 2026-11-24 ? Product links and recurring price snapshots

Invoice items optionally reference catalog products with `ON DELETE SET NULL`; invoice text and prices remain independent snapshots. Recurring schedules store a nullable JSON template containing all line details, with amount-only fallback for legacy schedules. Future line/price changes require explicit opt in when editing an invoice and are saved atomically with that invoice. This avoids retroactive price changes and preserves older schedules. Product selection follows the existing shared catalog and is limited to active USD entries, matching the editor currency; it does not require Stripe IDs or derive the billing interval from catalog metadata.

## 2026-11-24 ? Permanent billing deletion for the current phase

At the user's request, deleting an invoice now permanently removes it regardless of status or payment history instead of converting it to VOID. The bulk action clears all invoice statuses and recurring schedules within a company/account scope; list filters do not narrow it. Client deletion removes all client billing records atomically and preserves the source lead by detaching its client link. Deleting the last invoice of a series removes its schedule. App confirmations explicitly describe irreversible data/reporting loss and the absence of external refunds. No existing user records were deleted while implementing this change; database validation uses rolled-back fixtures. Revisit this deletion policy when accounting-retention requirements change.

## 2026-11-24 ? Bulk selection for Leads and Clients

Reuse the Sitewide Users interaction pattern (row/select-all checkboxes, count, clear, and confirmed deletion) through one shared desktop/mobile selection provider. Select all means the current rendered list; switching scope/list contents resets the selection. Unlike sequential per-record requests, these endpoints validate every selected ID inside one transaction before deleting anything. A stale or inaccessible record rejects the batch. This keeps company/assignment permissions and client billing cleanup consistent and avoids partially deleted selections. Deleting source leads preserves converted clients; deleting clients preserves/unlinks source leads while removing client billing.

## 2026-11-24 ? Shared workspace management permissions

Keep a single primary role per user and share capabilities between role types. Company settings/payment management allow OWNER, ADMIN, and SUPERADMIN through one helper used by the active CompanySettings UI and company API. This fixes the UI/API mismatch without adding multi-role schema or granting this screen cross-workspace access. Regular USER remains excluded.

## 2026-11-24 ? Hide unavailable payment administration

Payment Details is rendered only for workspace management roles (Owner, Admin, Superadmin). Regular users do not see a disabled section or a role-warning banner. UI visibility and company-save authorization use the same shared permission helper; hiding controls does not replace API authorization. A future role model may separate platform Superadmin access from one role per workspace, but that schema change is not part of this fix.

## 2026-11-24: Freeze invoice fee choices and preserve payment history

Each invoice stores its effective Stripe fee responsibility. New invoices snapshot the workspace default unless overridden; recurring generation snapshots the series choice. Existing invoices are backfilled from the series or workspace setting used by checkout before rollout. Changes to workspace defaults cannot silently change an already issued invoice. Updating future recurring settings requires explicit opt-in.

Manual paid-date updates write the invoice and latest manual payment atomically. Stripe settlement timestamps remain authoritative and are not edited by this control. Catalog editing preserves product IDs and existing invoice/recurring price snapshots.

## 2026-11-24: Compatible products and one shared invoice schedule

Invoice type is chosen before line entry. Product and custom-item entry are separate actions. One-time invoices accept one-time catalog products; recurring invoices accept subscription products with a matching supported interval. The first subscription product sets the schedule, and quantity changes retain its saved price. Product lines can be converted to custom charges explicitly. API/send/draft save boundaries enforce compatibility; unchanged legacy product links are preserved during edits. Future scheduled invoice generation continues using saved snapshots.

Reuse existing daily/weekly/monthly/quarterly/yearly scheduling without changing the database schema. Map exact equivalent product cadences (three months/twelve months); exclude other counts rather than silently changing billing cadence. Arbitrary interval counts remain future work. Recurring creation routes belong to the Recurring Payments sidebar item even when nested under /dashboard/invoices.

## 2026-11-24: Sitewide subscription evidence and selection scope

Sitewide Users shows the workspace owner's saved plan and Stripe subscription link, differentiating Stripe Pro, manual Pro, trials, linked-only records and inherited coverage. It does not perform one Stripe request per user or claim to verify the most recent payment. This avoids slow/error-prone list loads and double-counting teammate seats. Role-filter changes clear selection; bulk deletion submits only currently visible selected IDs. Owner deletion retains its explicit company/member cascade warning and existing server authorization.


## 2026-11-24 — Shared scheduling reservations and verified paid confirmation

Team pages use Individual, Member selection, Round robin or Collective modes. PostgreSQL host locks serialize assignment and conflicts across primary hosts and participants. Existing appointments retain agreed price, duration and buffer snapshots. Paid meetings use fifteen-minute card-only holds linked to one invoice; late/conflicting payments require staff review and do not silently refund or double-book. Durable notification jobs and Google account leases/cursors provide recovery. New scheduling tables use RLS with server-only access. Minute maintenance uses Supabase cron/pg_net with a Vault signing credential, short-lived HMAC headers and atomic replay protection (no bearer secret in the extension-owned HTTP queue) because the existing Vercel Hobby plan does not support a minute cron; no plan upgrade is authorized or required.

## 2026-11-24 — Subscription products own invoice cadence

A recurring invoice with subscription products displays its saved schedule and source product as a read-only summary. All line items repeat together; products with different cadences require separate invoices. Without products, schedule controls remain editable. Catalog edits do not rewrite existing agreements.


## 2026-11-24 — Protect legacy booking intake at the database boundary

The legacy Booking table had row security disabled. Scheduling pages and intake use authorized server APIs, and source review found no direct Supabase booking subscriptions to preserve. Enabled Booking RLS with no anonymous policies; proved anonymous role reads return no rows while the existing server role retains its original booking rows. This protects both existing customer details and newly collected intake answers without changing booking data.


## 2026-11-25 — Deadline-driven trials without customer archival

Retain the existing 30-day trial plus seven-day grace period. Centralize deadline calculation, deriving missing legacy deadlines from registration rather than starting fresh. Minute maintenance normalizes overdue unpaid trial tiers even for inactive users; admin screens display effective owner access and dated active/grace/expired labels. Updates are conditional on the original tier/deadline and no subscription link, preserving concurrent extensions/upgrades and paid/manual Pro grants.

Trial expiration must not archive client records. The previous login-time archive could hide a paid workspace’s customers when a teammate’s personal trial expired. Expiry now changes only entitlement metadata and preserves historical deadlines; Free creation limits and Pro feature checks remain. Spam review is separate from trial timing: the November cohort has no verified addresses/activity, but no account is disabled merely for that reason. User explicitly trusts Ramsey Sweis and excludes him from proposed spam cleanup.


## 2026-11-25: Require account email ownership proof

The old `isConfirmed` flag was set by invitation acceptance only, while password registrations and Google sign-ins created usable sessions without setting it. It now represents accepted email proof, appears beside Name in Sitewide Users, and gates authenticated workspace access for existing and new accounts. Password signup uses purpose-bound, hashed, 24-hour verification secrets stored in the existing MagicLink table; an explicit POST action consumes them, avoiding email scanner GET consumption. No migration or bulk confirmation of existing users is required.

Gmail/hosted Google Workspace accounts confirm after token validation; third-party Google emails require fresh mailbox proof because Google is not necessarily authoritative for them (https://developers.google.com/identity/gsi/web/guides/verify-google-id-token). Emailed login links and invitations are one-time proofs; generated administrative links are not. Old sessions are revoked during verification; unverified passwords are randomized on first Google/magic-link confirmation to prevent preregistration takeover. Confirmation does not reset trials or modify plans. This introduces a required verification step for legacy unconfirmed users and must be included in rollout communication.

2026-11-25 — Email confirmation uses one click in the email. A visible browser page submits the one-time proof to the existing POST endpoint and opens onboarding after success. A plain HTTP GET does not consume the token. The confirmation state change is claimed inside the proof transaction before notifying Superadmins by email.

2026-11-25 — Bind new support sessions to the original live management session. The server rechecks the original account and workspace permissions on access and supplies its email to the menu. Only a confirmed Superadmin may inspect an unconfirmed account. Its confirmation flag stays false and Stripe connection routes require confirmed ownership. The switch uses the existing Session store.

2026-11-25 — Allow explicit confirmation changes from a direct Superadmin session in Sitewide Users. A status transition revokes the target’s sessions and outstanding email proofs in the same transaction. Confirmation notices name the administrator for manual approvals.

## 2026-11-25 — Evidence for release readiness

The readiness report uses dated workflow observations and executed test results. Each result belongs to a named check and environment. An unresolved issue or unverified delivery flow stays visible until a new result is recorded. This replaces the April keyword scoring decision.

### November 25, 2026 — Scheduling and invoicing share a single setup flow

New owners enter their name before entering the dashboard. Their workspace uses that name unless they supply a separate business name. This gives scheduling-only businesses an immediate starting point and lets invoice senders configure branding when needed. Invited members use their existing workspace. Previously completed workspaces keep dashboard access.

- November 25, 2026 — The owner now chooses one client-facing name for bookings and invoice branding. Team members keep individual names. A business can override the bank payee when enabling checks.

## 2026-11-30 ? Landing-page focus and pricing
Focus the public pitch on web designers, developers and small agencies while retaining the broader app. Resolve advertised Pro pricing from checkout configuration and cache for five minutes; fail to an explicit unavailable state when a configured Stripe price cannot be verified. Use labeled fictional product proof until authentic customer proof is available. Describe digital signing without asserting legal compliance.

## 2026-11-30 ? Public invoice acquisition tool
Reuse DocumentPreview, InvoicePDF and invoice-display totals for an anonymous `/free-invoice-generator` page. Use a separate local form because the dashboard editor depends on authenticated client/product queries and invoice mutations. Generate the PDF in the browser with the existing renderer; no anonymous write endpoint, email gate, stored draft or payment link. Restrict the initial release to USD and bounded line items. Retain ClientWave attribution and offer signup separately.

## 2026-11-30 ? Optional payment instructions
Use one shared checkbox/text-area component for free invoice drafts, owner onboarding and Business Settings. Store workspace instructions as nullable Company text (null means disabled), so existing companies remain unchanged without a separate flag. Validate length and workspace authorization, escape email HTML and omit payment instructions from paid receipts. Free invoices support optional Venmo/Zelle/check instructions with required details when selected, render locally, and omit third-party QR fetches. Existing archived PDFs remain unchanged until explicitly regenerated. One additive migration is local-only pending a reviewed production release.
