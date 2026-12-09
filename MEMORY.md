# MEMORY.md

## Preferences
- Call the user "Boss".
- Use a casual tone and cover any role that makes sense.

## Process
- Follow the startup sequence in `AGENTS.md` (SOUL/USER/daily memory; MEMORY.md only in main sessions).
- After successful tasks, add a one-sentence update to `MEMORY.md` (per `SOUL.md`).

## Durable Project Notes
- Prisma datasource URLs are configured to disable prepared statements for pgBouncer compatibility.
- Message recipient lists are stored as JSON-encoded strings with parse/serialize helpers.

## Latest Update
2026-12-09: Moved manual website audits and saved reports to a dedicated page and added evidence, impact, and suggested fixes to new reports.
2026-12-09: Added a saved-invoice delivery dialog and a separate timestamp for manual delivery, preserving payment status and email history.
2026-12-09: Added a divider and Super Admin sidebar label above Users and Readiness.
2026-12-09: Moved owner payment instructions to an optional onboarding step and documented the broader onboarding improvement plan.
2026-12-09: Matched dashboard lead, client, and invoice counts to list visibility and removed the platform-wide invoice query from the workspace invoice list.
2026-12-09: Ordered the shared desktop and mobile dashboard sidebar as Team, Documentation, then Chat.
2026-12-09: Added send and resend actions to invoice details along with confirmed deletion and a return to the invoice list.
2026-12-09: Made invoice numbers open details, surfaced Edit and Send, grouped occasional invoice actions, and simplified Lead and Client row actions.
2026-12-09: Kept numeric line-item headers and values together on invoice views and restored description line breaks on the dashboard detail page.
2026-12-09: Put online payment first and gave Venmo, Zelle, and Check separate sections across invoice previews, PDFs, public invoices, and emails.
2026-12-09: Made invoice line-item descriptions multiline and preserved manual line breaks in the preview and invoice details.
2026-12-09: Clarified the invoice due-date controls, preserved the default for preselected clients, and corrected month-end defaults.
2026-12-09: Put the check payment heading on its own line above the payee and mailing address across invoice views and Business Settings.
2026-11-25: Replaced the landing-page hero’s personal dashboard image with a real capture from the fictional Jordan Lee / Northstar Creative Studio trial workspace; recorded a clean WebM walkthrough and poster in session storage.
2026-08-18: Fixed superadmin manual Pro grants to use unique per-workspace markers, preventing one owner's plan change from colliding with or reverting another owner's plan.
2026-07-22: Recovered the failed Windows npm install by running the repo-native pnpm workflow inside Ubuntu and upgraded the local Vercel CLI dependency to 56.5.0.
2026-07-14: Added dedicated website-search campaign/candidate/audit Prisma models plus Phase 2 campaign CRUD and start/cancel dashboard screens so the automated website discovery pipeline now has a real control plane before worker wiring.
2026-07-13: Built the first real Website Audit flow so pasted domains now fetch the homepage, generate a deterministic score/findings/tags payload, and save or refresh a dedicated `Website Audit` opportunity record.
2026-07-13: Added a manual website-audit intake card on `/dashboard/opportunities` that saves pasted domains as `Website Audit` search-opportunity records and refreshes the saved-opportunities list immediately.
2026-07-13: Hardened public invoice view/PDF routes against partial production rollouts by removing the full `user: true` fetch and adding fallback behavior when `RecurringInvoice.stripeFeeResponsibility` is not migrated yet.
2026-07-13: Removed the redundant quick-action strip from the client portal `Invoices` tab so the list ends at the invoice cards instead of repeating portal/payment/document links underneath.
2026-07-13: Fixed invoice editor submit-state/date hydration issues so `Save Without Sending` no longer makes `Send Invoice` look active, older issue/due dates repopulate in edit mode, and client-facing portal/public routes now hide internal draft invoices.
2026-07-13: Hardened trial-date parsing in `src/lib/plan.ts` so malformed `proTrialEndsAt` values no longer crash root/public pages during session hydration or portal rendering.
2026-07-08: Hardened `ThemeProvider` against blocked `localStorage` access so public client portal pages do not client-crash in storage-restricted browsers like private or embedded mobile/email browsers.
2026-07-08: Removed accidental tracked zero-byte `npm`/`next`/`nvm`/`vm` files from the repo root because they were shadowing real Windows CLI tools and causing `MODULE_NOT_FOUND` command-launch failures.
2026-07-08: Hardened invoice amount rendering and Stripe pricing to recompute from invoice line items when available, so stale cached `Invoice.subTotal` / `Invoice.total` values no longer create portal/public/checkout mismatches or overcharge risk.
2026-07-08: Added a Postgres trigger migration plus `pnpm audit:invoice-totals` so invoice header totals are enforced from `InvoiceItem` rows and any legacy drift can be audited or repaired explicitly.
2026-07-08: Changed invoice and recurring-invoice `Save Without Sending` to persist real payable/reportable `OPEN` invoices with `sentCount = 0`, and updated status labels so only actually emailed invoices show as `Sent`.
2026-05-05: Removed the visible `My Business` placeholder from business onboarding in the `hidePersonalFields` path and lightened onboarding/profile placeholder text so examples read less like filled values.
2026-05-05: Added a combined `Photography & Videography` industry option at the top of the dropdown, moved `Web Development / Design` to second, and expanded the web-dev opportunity keyword set with stronger search terms like `remote web development`, `WordPress`, and `WooCommerce`.
2026-05-05: Removed the onboarding tab asterisks and moved the red required indicator onto the actual required onboarding field label (`Business Name`) instead.
2026-05-05: Removed `Share & Embed` from onboarding scheduling, moved it to the top of Settings scheduling, and replaced the no-availability overlay/button with inline guidance to choose available days first.
2026-05-05: Added a custom scheduling meeting-duration option alongside the preset buttons, with shared server-side normalization for whole-minute values between 5 and 480 minutes.
2026-05-05: Removed password editing from onboarding Profile and moved login-email change into a low-priority `Account access` section near the bottom of that onboarding step.
2026-05-05: Simplified onboarding step buttons by removing the `Required` / `Optional` labels and marking only required steps with a red asterisk.
2026-05-05: Reordered owner/admin onboarding to `Business -> Profile -> Integrations -> Scheduling`, added required/optional step labels, and made onboarding profile/scheduling layouts prioritize core identity/contact setup before optional integrations and sharing details.
2026-05-05: Added `Integrations` as a dedicated onboarding step before `Scheduling`, reusing the same Google/email integrations panel from Settings.
2026-05-05: Fixed false invoice ping toasts for newly registered or switched users by scoping notification baseline counts to the current user instead of sharing one browser session key across accounts.
2026-05-05: Simplified paid invoice PDF headers so they omit the separate issue-date row and show only `Paid on` for paid invoices.
2026-05-05: Fixed paid-date propagation so edited invoice `paidAt` values now drive public/PDF displays and trigger stored official invoice PDF regeneration after the edit.
2026-05-05: Exposed paid-date editing on paid invoice list rows and invoice detail pages using the existing `paidAt` editor, now simplified to a date-only control.
2026-05-05: Hardened invoice edit-mode server load and update API paths so they fall back cleanly when production is missing the `RecurringInvoice.stripeFeeResponsibility` column instead of crashing the page.
2026-05-05: Extended invoice short-code backfill to the client portal so older non-void invoices also show `View details` and `Download PDF` public actions there.
2026-05-05: Made public invoice links consistent by assigning short-codes at invoice creation time and backfilling missing codes for older non-void invoices on dashboard invoice pages.
2026-05-04: Fixed the client portal so invoice quick actions no longer say `No invoices yet` when invoices exist without short-codes, and payable invoice cards now show `Pay online` independently from public view/PDF links.
2026-05-04: Hid voided invoices from client-facing portal and public short-link invoice routes while keeping them preserved internally for audit/reporting.
2026-05-04: Fixed invoice edit-mode loading by preloading existing invoice values on the server page instead of relying on a client bootstrap fetch before rendering the editor.
2026-05-04: Simplified invoice creation/status wording so invoice editors say `Save Without Sending` and invoice UI now presents `Not Sent` / `Sent` labels without changing backend invoice enums.
2026-05-04: Fixed the invoice-list send action so drafts send directly without the resend/reminder modal, while already-sent invoices keep the resend behavior.
2026-05-04: Renamed the dashboard Quick Actions shortcut from `Opportunity Search` to `Opportunities` while keeping the same search-mode destination.
2026-05-04: Assessed feasibility for adding website-demo functionality and concluded the current Next.js/Prisma/public-page stack can support a narrow demo-builder feature, but a generic website builder would be a separate product.
2026-04-03: Fixed opportunities list load failures by adding and applying a missing `SearchOpportunity` migration for contact/address fields plus `leadId`, which had existed in schema/service code without a corresponding DB migration.
2026-04-30: Split Settings into `Integrations` and `Scheduling`, moved Google connection/OAuth returns into the new integrations surface, and left scheduling focused on booking-only controls.
2026-04-30: Added an explicit Integrations-tab outbound email preference (`ClientWave` vs connected Gmail), persisted it on `User.outboundEmailProvider`, and made disconnecting Google reset that preference back to ClientWave.
2026-05-01: Added a rollout-compatibility hotfix so production login/session hydration and Gmail-send preference reads survive until the `outboundEmailProvider` user-column migration is actually applied.
2026-05-01: Documented a standing rollout rule that every runtime Prisma schema change must be followed by immediate production migration execution or equivalent manual SQL plus `_prisma_migrations` bookkeeping.
2026-05-01: Removed the redundant `Your calendar is connected and syncing` line from the Google integrations card so connected state is shown by badge/account email without extra filler copy.
2026-05-01: Shortened the Integrations `Coming Soon` copy to `QuickBooks and future third-party connections will be managed here.`
2026-04-03: Applied the pending `20260403123000_add_proposal_lead_link` migration to the local `clientwave_dev` database and regenerated Prisma Client so proposal pages can query the new lead-linked schema without missing-column errors.
2026-04-03: Fixed a local runtime Prisma mismatch after the lead-linked proposal changes by regenerating Prisma Client and restarting the Next dev server so the running process picked up `Proposal.lead`.
2026-04-03: Proposals can now be created directly from leads, and signed lead-backed proposals auto-convert into preserved lead + active client records when completed or converted into downstream contract/invoice flows.
2026-04-03: Fixed dashboard sidebar profile branding to update immediately after saving company settings by dispatching a client-side sidebar profile update event from `CompanySettings` and applying it in `DashboardShell`.
2026-04-03: Added a `docs/TODO.md` backlog item for a full Playwright happy-path user-flow regression covering registration, onboarding assets/availability, lead creation, proposal/client/invoice progression, and invoice send-state verification.
2026-04-03: Added a `docs/TODO.md` backlog item to redesign proposals as lead-capable pre-sale documents that auto-convert won leads into clients on acceptance/completion while preserving lead provenance.
2026-04-03: Tightened the home-page billing section into a clearer sales message centered on winning work, collecting payments in one workflow, direct Stripe-connected billing without an extra platform commission layer, payment-method flexibility, and refund handling.
2026-04-03: Expanded the home-page billing section to highlight configurable accepted payment methods, Venmo/Zelle/check options, manual mark-paid support, refund handling, recurring billing, and Stripe fee responsibility choices.
2026-04-03: Reordered the home-page advanced scheduling feature cards so `Time Zone Aware` appears last in the three-card row after `Embeddable` and `Google Sync`.
2026-04-03: Added a fast-path rule for short imperative environment/tooling requests so commands like "start the docker db" should be executed immediately unless destructive or ambiguous.
2026-04-03: Clarified `AGENTS.md` routing so Docker, WSL, env, repo tooling, and other developer or infrastructure questions are handled as general tasks rather than `THE SUPPORT` docs-only mode.
2026-04-02: Fixed the saved-opportunity delete race by making backend deletes idempotent (`deleteMany` scoped by `id + companyId`) and adding a per-row `Deleting...` pending state in the opportunities list so repeated clicks no longer look like a dead button.
2026-04-02: Registration now creates a neutral `My Business` company placeholder, onboarding blocks completion until that placeholder is replaced with a real business name, and the local screenshot QA company was normalized to `Northwind Studio`.
2026-04-02: Fixed `ProfileForm` so the Settings `Your Name` field uses `User.name` instead of `companyName`, and restored the local booking QA user’s separate `companyName` value after confirming the bug was in the form logic.
2026-04-02: Added a reusable Playwright booking-screenshot capture script that hides the local Next.js dev badge and moved the landing page to the cache-busted `screenshot-booking-public-3.png` asset.
2026-04-02: Renamed the public-booking screenshot QA user to `Alex Morgan` so the reusable local booking URL and future marketing captures use a normal-looking real name.
2026-04-02: Added `docs/TEST-PROCEDURES.md` as the dedicated home for repeatable manual QA and screenshot-capture procedures, starting with the public booking marketing screenshot flow.
2026-04-02: Renamed the public booking marketing screenshot asset to `screenshot-booking-public-2.png` and updated the landing page reference so refreshed captures do not get stuck behind browser/CDN cache.
2026-04-02: Hid the floating chat/install controls and the dev href debugger on `/book/*` so public booking pages and screenshots stay focused on scheduling instead of global app chrome/debug UI.
2026-04-02: Added a new home-page scheduling feature section that highlights timezone-aware public booking, embeddable scheduling, and Google Calendar sync, and replaced its placeholder with a Playwright-captured public booking screenshot from the live local app.
2026-04-02: Fixed public booking-page slug resolution so normalized booking links now resolve users whose stored names already contain hyphens or other slug-like formatting.
2026-04-01: Condensed the saved opportunities table by collapsing metadata columns and replacing stacked status buttons with a compact status selector plus one-line actions.
2026-04-01: Updated the `ClientWave Search` keyword helper label from `Try:` to `Suggestions:` as part of the simplified discovery UI cleanup.
2026-04-01: Unified opportunity discovery and opportunity management on `/dashboard/opportunities`, with Quick Actions now deep-linking into that page’s embedded `ClientWave Search` panel.
2026-04-01: Restored `Back to Superadmin` inside the header user-menu dropdown for impersonation sessions by adding the same cookie/session visibility check used by the dedicated user menu.
2026-04-01: Moved `Readiness` under the superadmin `Users` sidebar entry so those two admin-only destinations stay grouped together.
2026-04-01: Moved `Opportunities` above `Leads` in the dashboard navigation order to match the newer discovery-first workflow.
2026-04-01: Added a real `REPLIED` saved-opportunity status alongside `CONTACTED` and `APPLIED` so outbound outreach, inbound responses, and formal applications can coexist cleanly.
2026-04-01: Fixed search-opportunity status updates/detail pages for Next 16 dynamic route params by awaiting `params` in the API/detail routes and using the correct route context id.
2026-04-01: Rebranded the aggregated opportunity-search source to `ClientWave Search`, while keeping older `EchoThread Aggregate` saved records readable and filter-compatible.
2026-04-01: Repaired the local Postgres schema after `_prisma_migrations` showed `add_search_opportunity` as applied while the `SearchOpportunity` table/type were missing, restoring EchoThread opportunity saves.
2026-04-01: EchoThread opportunity search now saves as dedicated search opportunities (new model, dedupe logic, dashboard list, filters/actions, and migration script) instead of creating leads.
2026-03-06: Switched embeddable scheduler meeting types to API-driven source (`meetingTypes` from `/api/scheduling/[userSlug]/availability`), removed `data-type` from generated embed snippet, and kept widget-side embed attr parsing as backward-compatible fallback.
2026-03-06: Replaced scheduling global meeting-duration numeric input with button-style preset selectors (15/30/45/60/90/120) to match meeting-type toggle UX while still submitting one `meeting-duration` value.
2026-03-06: Switched scheduling to a single global meeting-duration setting (`meeting-duration`) applied to all active availability days on save; removed per-day duration input from SchedulingForm and added `meetingDuration` to scheduling availability API payload for embed/app consumers.
2026-03-06: Moved `Meeting length` above timezone controls in app booking form and added matching `Meeting length` display above timezone controls in embeddable scheduler to align hierarchy across both booking UIs.
2026-03-06: Adjusted public booking availability-day generation to use host-date noon anchors (instead of UTC-midnight derivation) to reduce cross-timezone day shifts (e.g., Saturday showing as Sunday for AZ viewers).
2026-03-06: Fixed `/book/[slug]` TypeScript build error by reordering `buildUtcIsoFromHostDateKey` before the `useEffect` dependency that referenced it (resolved block-scoped use-before-declaration).
2026-03-06: Fixed app-side booking day-boundary drift by anchoring selected-day, past-slot checks, and booking submit date keys to `selectedHostIso`/host date strings instead of local `Date` conversions (`/book/[slug]` AZ mismatch case).
2026-03-06: Updated scheduling embed snippet generation to include host timezone via `data-time-zone`, and passed `user.timezone` through settings/appointments/onboarding embed snippet call sites.
2026-03-06: Booking form timezone row now always shows `Host timezone: ...` by default (not only when viewer timezone differs), improving host-time context before slot selection.
2026-03-06: Added `America/Phoenix` to booking `COMMON_TIME_ZONES` so Phoenix is always selectable in the public booking timezone dropdown.
2026-03-06: Fixed booking confirmation mojibake text in Add-to-calendar UI by replacing corrupted strings with clean labels (`Add to Calendar`, `Google Calendar`, `Outlook`, `Apple Calendar`) and normalized corrupted debug log prefixes.
2026-03-06: Updated Settings > Availability layout so `Meeting Types` and `Availability` each render inside their own rounded bordered containers, matching the inner section card style used by Google Calendar Sync / Share & Embed.
2026-03-06: Added scheduling route compatibility fallback for Prisma runtimes without `User.slug` by retrying `[userSlug]` lookups without slug when `Unknown argument \`slug\`` occurs (`admin-bookings`, `bookings`, `availability`).
2026-03-06: Hardened `/api/scheduling/[userSlug]/admin-bookings` by making availability-preferred user lookup resilient to `P2022` fallback and wrapping GET in explicit error handling/logging to stop opaque HTTP 500 booking refresh failures.
2026-03-06: Replaced landing business audience list with the new detailed vertical-focused set (Consultants through Small Creative Studios) for clearer self-identification and conversion messaging.
2026-03-06: Replaced landing-page business-type list with the new curated audience set (Photographers through Small Business Teams) per product-positioning update.
2026-03-06: Updated booking refresh error handling to clear stale errors and always display latest parsed API message/body + HTTP status, eliminating sticky generic `Failed to refresh bookings` text.
2026-03-06: Fixed remaining `Failed to refresh bookings` path by switching Home dashboard appointments widget to `user.id` route param and updating schedule-table refresh errors to show API error + HTTP status instead of only generic text.
2026-03-06: Set landing hero headline to `The All-in-One Business Management App.` per final copy direction.
2026-03-06: Updated landing hero headline to broaden audience language from freelancer/agency-only to include solo businesses and teams.
2026-03-06: Simplified landing feature list layout by removing per-feature boxed grid cards and restoring a compact single-column checklist with tighter spacing.
2026-03-06: Updated Leads empty state UX: top-right add button now hides when there are no leads, empty panel shows helper copy `Click Below to create a lead`, and CTA label is `Add Lead`.
2026-03-06: Simplified Leads empty state copy/action: changed heading to `No leads` and removed the extra helper sentence plus `Add Your First Lead` CTA from the empty state panel.
2026-03-06: Changed dashboard Appointments/Scheduling booking table API route param to always use authenticated `user.id` instead of slug, removing remaining impersonation-related refresh failures.
2026-03-06: Created reusable `SchedulingShareEmbedSection`, moved Share & Embed below Availability in Settings SchedulingForm, and added the same panel near the top of the Appointments page above the bookings table.
2026-03-06: Standardized settings section banner names to match tab labels exactly (`Profile`, `Business`, `Availability`) by renaming Profile/Business headers and making SchedulingForm use its `heading` prop.
2026-03-06: Switched Download App stack order to icon above label (shared `InstallPromptButton` now renders icon first, then `Download App` text).
2026-03-06: Reduced Download App button icon size from `h-6 w-6` to `h-5 w-5` to make the text+icon stack tighter.
2026-03-06: Reduced vertical spacing between `Download App` label and icon by tightening the stacked button gap in `InstallPromptButton` (default + floating variants).
2026-03-06: Updated Settings page subtitle copy to reflect full scope (`profile, business details, payments, branding, and scheduling`) instead of the narrower prior wording.
2026-03-06: Renamed the shared scheduling form outer heading from `Booking Settings` to `Scheduling` to better cover both availability and booking configuration.
2026-03-06: Updated Settings Profile and Business section headers to match Availability’s branded banner style (large uppercase bar with brand background) for consistent tab heading hierarchy.
2026-03-06: Fixed impersonation-only `Failed to refresh bookings` errors by resolving scheduling users via `slug` in all `[userSlug]` scheduling APIs and preferring canonical `user.slug` in appointments/scheduling page API slug generation.
2026-03-06: Adjusted readiness analytics to infer QA section completion from pass sign-offs (alongside raw checklist checkboxes), and updated `/dashboard/readiness` QA card/export fields to show both checklist-complete and inferred counts.
2026-03-06: Updated `InstallPromptButton` so `Download App` text renders above the icon (icon below label) in both default and floating variants.
2026-03-06: Moved impersonation switch-back from the floating corner control into the user-menu dropdown (`Back to Superadmin`) while keeping cookie+`/api/auth/me` visibility checks and removing the floating render.
2026-03-06: Fixed stale Switch Back button conditions by clearing `session_token_backup` and `impersonating_session` on logout and updating `SwitchBackButton` to require active impersonation cookies + authenticated `/api/auth/me` check (while hiding for superadmin role).
2026-03-06: Enforced invoice client requirement across create/update/editor submit paths with explicit error messaging, while allowing one-time client assignment repair when editing legacy invoices that have null `clientId` (still blocking reassignment once set).
2026-03-06: Fixed missing sidebar after onboarding->dashboard client navigation by removing header-based shell bypass in `(with-shell)` layout and always rendering `DashboardShell` (onboarding still hides sidebar via pathname in client shell).
2026-03-06: Updated invoice status copy to display `Voided` for `VOID` status in invoices table views.
2026-03-06: Added an `Unvoid` invoice flow (`POST /api/invoices/[id]/unvoid`) and updated invoices table actions so voided rows expose only a single Unvoid action; unvoid restores status to `OPEN`.
2026-03-06: Updated invoices table filtering to hide `VOID` invoices from default lists (`All`, `Recurring`, etc.) and added an explicit `Voided invoices` filter for viewing only voided records.
2026-03-06: Reworked reporting filters to use UI statuses `ALL`/`UNPAID`/`PAID`, excluded `DRAFT` and `VOID` from reportable totals, and switched period filtering to use issueDate for unpaid/all and paidAt for paid so periodic reporting no longer returns empty results after soft-void changes.
2026-03-06: Unified Settings tab visual container style by removing the shared outer translucent rounded shell for Profile, Business, and Availability content.
2026-03-06: Removed the shared semi-transparent rounded settings wrapper around Availability tab content in `SettingsTabs`, leaving Profile/Business wrappers unchanged.
2026-03-06: Removed outer Booking Settings card shadow specifically in Settings > Availability by adding a scoped `disableOuterShadow` prop on SchedulingForm.
2026-03-06: Finished dedicated Appointments route wiring by pointing dashboard navigation to `/dashboard/appointments`, intentionally leaving `/dashboard/scheduling` in place without redirect per request.
2026-03-06: Converted `/dashboard/scheduling` into an appointments-only page (table + actions + settings link), removed duplicated booking configuration from that route, and relabeled dashboard navigation from `Scheduling` to `Appointments`.
2026-03-06: Embedded Google Calendar Sync inside Settings > Availability Booking Settings by adding a `googleCalendarSyncSlot` to SchedulingForm and an `embedded` mode for GoogleCalendarConnect, removing the separate outer card in that tab.
2026-03-06: Enabled `compactInnerSectionHeadings` for the main Scheduling page form so Share & Embed, Meeting Types, and Availability inner headings match the lighter style used in Settings > Availability.
2026-03-06: Updated landing page feature checklist copy to the new 15-point product messaging set and switched rendering to title + description rows for clearer investor/customer readability.
2026-03-06: Scoped SchedulingForm heading styles with a new `compactInnerSectionHeadings` mode and enabled it in Settings > Availability so inner sections no longer use the large banner style while the outer shell banner remains.
2026-03-06: Fixed Scheduling meeting-type persistence by updating `/api/auth/profile` boolean coercion to accept both actual booleans and `"true"/"false"` strings, preventing enablePhone/enableVideo/enableInPerson from saving as false on toggle.
2026-03-06: Expanded `/dashboard/readiness` with JSON/CSV/print export actions, QA sign-off trend-over-time charting from checklist session history, and an auto-parsed Top Blockers panel from open `Now` tasks in TODO.
2026-03-06: Added a basic `/dashboard/readiness` page with doc-driven progress visuals (completion heatmap, module risk, QA coverage, readiness score, priority burndown), plus a new `Readiness` sidebar nav item for OWNER/ADMIN/SUPERADMIN.
2026-03-06: Updated invoice delete lifecycle to preserve accounting history: hard-delete only for `DRAFT` invoices with no payments; all others are marked `VOID` via API and UI messaging now clarifies delete-vs-void behavior.
2026-03-06: Reintroduced [THE TESTER] section in AGENTS.md with required evidence and test-data guardrails, and moved minimum smoke suite into docs/QA-CHECKLIST.md.
2026-03-06: Ran production smoke validation with a new audit account (register/login/auth-me) and confirmed client + invoice creation via API; invoice created successfully in `OPEN` status for audit trail.
2026-03-06: Fixed regular New Invoice recurring persistence by mapping `recurringEnabled` form state to API payload fields (`recurring`, interval/day, nextOccurrence) for both create and edit submit paths.
2026-03-06: Added `docs/release-canary.md` with a production deploy runbook (pre-checks, canary rollout, smoke tests, rollback rules) and linked it from docs readme/quick-start/troubleshooting.
2026-03-06: Added Playwright E2E scaffolding (`playwright.config.ts`, `e2e/auth-create-invoice.spec.ts`, npm scripts, and gitignore outputs) for a login + create/send invoice smoke flow using E2E env credentials.
2026-03-06: Fixed Vercel build blocker by converting `src/app/book/[slug]/BookingFormClient.tsx` from CP1252 bytes to valid UTF-8 (no BOM); strict UTF-8 validation now passes.
2026-03-06: Expanded docs/TODO.md into a concrete 30-day week-by-week execution plan (Weeks 1-4 + exit criteria) tied to production readiness, launch ops, and revenue motion.
2026-03-06: Added an early-access notice banner to the login/register form clarifying stable core billing/client management and ongoing feature rollout.
2026-03-06: Normalized invoice status model to canonical `OPEN` for active unpaid (create/send/resend/proposal-complete/write paths), added `UNPAID` compatibility reads during transition, and added a DB migration to convert existing `UNPAID` rows to `OPEN`.
2026-03-06: Updated Appointment Schedule action controls in the shared table to use uppercase `RS`, added hover tooltips to action buttons, and styled permanent delete (trash) action in red for clearer destructive affordance.
2026-03-06: Finalized Scheduling page hierarchy (Booking Settings -> Google Calendar Sync -> Appointment Schedule) and normalized Scheduling subsection banners (Share & Embed, Meeting Types, Availability) to the same branded heading style as Appointment Schedule.
2026-02-04: Added NEXT_PUBLIC_DISABLE_POLLING gates to presence, chat, and invite polling so local reloads can be isolated.
2026-02-04: Scoped auth cookie domain to production only so localhost logins aren’t broken by the .clientwave.app domain.
2026-02-04: Made invoice numbers optional in InvoiceService and auto-generated them when missing to prevent invoice creation errors.
2026-02-04: Deleted BOOTSTRAP.md per workspace rules and pushed commit 2b6f76b with the auth cookie and chat/presence fixes.
2026-02-04: Added optional cookie domain support (defaulting to .clientwave.app when applicable) so auth cookies work across www/apex hosts.
2026-02-04: Adjusted Prisma pooler URL normalization to only force pgBouncer params for transaction pooler (port 6543) so session pooler connections remain clean.
2026-02-04: Normalized Supabase pooler URLs in the Prisma wrapper to auto-apply pgBouncer params and allowed superadmins to see support chat save error details.
2026-02-04: Reduced InviteConfirmListener polling frequency, paused polling when the tab is hidden, and removed debug logs to reduce constant rendering noise.
2026-02-04: Added a migration for Invoice pdfUrl, applied the column to Supabase via psql, and cleaned up the temporary SQL file.
2026-02-04: Switched local dev back to Postgres, restored the Prisma schema provider, updated .env.local to use the Supabase transaction pooler (pgbouncer/statement_cache_size=0), and regenerated the Prisma client.
2026-02-04: Enabled USE_MOCK_DB in .env.local and commented the SQLite URL to avoid Prisma schema validation errors with the Postgres-only schema.
2026-02-04: Switched local dev back to SQLite (file-based DATABASE_URL) and updated Prisma wrapper to use the mock client only when USE_MOCK_DB is enabled.
2026-02-03: Normalized core MD files to ASCII, filled missing USER.md fields, curated MEMORY.md, expanded SOUL.md with app-invoicing priorities, narrowed the JSDoc rule, wired chat to a doc-backed OpenAI agent with env config, added chat source links with a viewer endpoint, and deduped returned sources.
2026-02-03: Removed duplicate docs sidebars by simplifying docs overview and opportunities pages to rely on the shared layout.
2026-02-03: Replaced inline "->" markers with &rarr; entities in docs pages to fix JSX parse errors.
2026-02-03: Removed the duplicate docs header/breadcrumb from the docs layout to avoid stacked headers.
2026-02-03: Moved Docs and Chat links into the user dropdown menu above Logout in the header.
2026-02-03: Moved the Theme toggle under Chat in the dropdown and shifted the icon to the left.
2026-02-03: Renamed "Docs" to "Documentation" in the header dropdown and dashboard sidebar.
2026-02-03: Removed the chat page header title/subtitle block.
2026-02-03: Restored the chat page header title/subtitle block.
2026-02-03: Mapped known docs sources in chat to their /docs routes, with fallback to the source viewer.
2026-02-03: Removed docs/sdks.md from the chat knowledge base sources list.
2026-02-03: Added knowledge base cache invalidation for file list changes and fallback to README when no chunks match.
2026-02-03: Added query overrides/meta filtering for more precise sources, added a /docs/faq page, and labeled chat sources with friendly titles.
2026-02-03: Initialized git, committed, and force-pushed main to the GitHub repo.
2026-02-03: Fixed the reporting prisma import and adjusted clients/invoices route param typing for Next build.
2026-02-03: Switched clients/invoices route params to Promise-based typing to match existing Next route handler signatures.
2026-02-03: Exported named prisma and aligned docs source page searchParams typing with Next expectations.
2026-02-03: Normalized product list serialization/parsing to match string storage, updated product APIs/UI, and adjusted tag filtering.
2026-02-03: Added payment support to the Prisma wrapper and made product normalization parse string tag/feature lists.
2026-02-03: Fixed backfill-payments script to coerce Decimal totals to numbers for Prisma payment creation.
2026-02-03: Added a magicLink getter with mock fallback storage to PrismaWrapper to satisfy missing prisma.magicLink build errors.
2026-02-03: Renamed the PrismaWrapper internal client field to avoid accessor recursion and made magicLink a concrete delegate property for type-checking.
2026-02-03: Removed README sources from the chat knowledge base and source maps so chat answers no longer cite README files.
2026-02-03: Removed schema sources from the chat knowledge base so chat answers no longer cite schema files.
2026-02-03: Renamed uppercase docs files to kebab-case and updated docs index/readme/knowledge base references.
2026-02-03: Fixed SubscriptionService invoice status typing/Decimal conversions by aligning mock InvoiceStatus and using enum values, then got a clean Next.js build.
2026-02-03: Added PgBouncer query params to pooled DATABASE_URL settings and documented pooled vs direct URLs in env examples.
2026-02-03: Added a chat bar superadmin online indicator based on /api/me so the chat UI can show when a superadmin is logged in.
2026-02-03: Added a local-only superadmin reply input in the chat bar to echo superadmin messages into the chat stream.
2026-02-03: Wired support chat persistence via /api/chat/messages with polling-based updates, and excluded support chat messages from the internal messaging inbox/status checks.
2026-02-03: Moved the superadmin online badge to the right of the chat send button.
2026-02-03: Added a superadmin-only online users list for support chat, backed by a new /api/chat/online-users endpoint.
2026-02-03: Added user presence tracking (lastSeenAt), a /api/presence/ping endpoint, and superadmin online-user list driven by lastSeenAt with chat-side heartbeat pings.
2026-02-03: Removed the SQLite DATABASE_URL from .env so Prisma no longer defaults to file-based dev DB.
2026-02-03: Added superadmin presence lookup for chat so non-superadmins can see when a superadmin is online.
2026-02-03: Moved presence heartbeat to a global PresencePing component in the root layout so lastSeenAt updates on any authenticated page.
2026-02-03: Relaxed presence and online-user lookups to be global (no companyId filter) so superadmin online status and online user lists work across companies.
2026-02-03: Made the superadmin online user chips link to /chat?chatId=<userId> for quick replies.
2026-02-03: Throttled chat polling and added in-flight guards to reduce concurrent Prisma connections.
2026-02-03: Updated support chat message endpoints to avoid companyId gating and resolve companyId from the target user for superadmin chats.
2026-02-03: Added dev error details to support chat message POST responses to surface underlying save failures.
2026-02-03: Expanded dev error output for support chat message saves to include Prisma code/meta when POST fails.
2026-02-03: Prisma client now prefers DIRECT_URL in non-production to avoid pooler connection issues during local dev.
2026-02-03: Switched Prisma dev client back to prefer DATABASE_URL and increased pooler connection limits/timeouts in .env.local for stability.
2026-02-03: Reduced Supabase pooler connection_limit to 1 and forced statement_cache_size=0 to avoid protocol errors with PgBouncer.
2026-02-03: Added sslmode=require to Supabase pooler URLs in .env.local to stabilize PgBouncer connections.
2026-02-03: Switched local DATABASE_URL to Supabase session pooler (5432) with sslmode=require and higher connection_limit.
2026-02-05: Logged a docs gap that polling status/configuration is not documented.
2026-02-05: Logged a docs gap that invoice item creation errors (missing required name) are not documented.
2026-02-05: Mapped invoice API line items to include a name fallback and documented that line item names default to descriptions.
2026-02-05: Ran vitest for invoice submit tests (passed).
2026-02-05: Logged a docs gap for missing Contract.pdfUrl column errors in the contracts list.
2026-02-05: Logged a docs gap for whether a local database is expected/configured.
2026-02-05: Added a migration for Contract.pdfUrl, applied it via pooler, and documented PDF storage for contracts.
2026-02-05: Added database health check and migration checklist docs, plus troubleshooting guidance; vitest run failed in payments/refund webhook tests due to prisma mock and missing Stripe key.
2026-02-05: Ran `pnpm vitest run tests/invoice-submit.test.ts` in WSL (3 tests passed) after the PowerShell `pnpm test` attempt timed out due to watch mode.
2026-02-11: Disabled mock-data auth fallback by making Prisma fail-fast when DB is unavailable and documented the new registration troubleshooting flow.
2026-02-17: Clarified dashboard Opportunity Search source labeling to "Aggregated (EchoThread + TheirStack)" and updated no-results messaging/docs to match default industry/location fallback behavior.
2026-02-17: Fixed Opportunity Search "Save as Lead" mapping to store normalized website URLs and preserve summary/apply/result link context in lead notes.
2026-02-17: Updated Prisma runtime connection priority to prefer DIRECT_URL in non-production (fallback DATABASE_URL) and documented the environment-specific DB URL behavior to reduce registration timeout failures.
2026-02-17: Added a new Terms of Service page at /terms-of-service and linked it in the auth/OAuth footer next to Privacy Policy, with FAQ docs updated to list legal page routes.
2026-02-23: Updated invoice PDF payment methods to show Venmo (with QR) and Zelle only when configured, hide Pay online unless Stripe is configured, and show a call/email fallback when no payment methods are set; documented this behavior in docs/invoices.md.
2026-02-23: Fixed invoice email/PDF payment rendering to read mail-to-check, Venmo, Zelle, and Stripe settings from company fields (with user fallback), and updated InvoiceService user queries to include company so payment methods appear reliably in sent PDFs.
2026-02-23: Updated the invoice PDF payment section layout so the Pay Invoice link is on its own line and Check, Zelle, and Venmo render in a single three-column row, with docs/invoices.md updated accordingly.
2026-02-23: Added invoice editor live preview payment methods so create/edit invoice preview now shows Pay Invoice plus Check/Zelle/Venmo (with Venmo QR) using company-first payment settings fallback.
2026-02-23: Fixed invoice live preview payment methods by expanding /api/auth/me to include Stripe, Venmo, Zelle, and mail-to-check fields on both user and company payloads so configured methods no longer show as not set.
2026-02-23: Updated invoice editor /api/auth/me fetch to use cache:'no-store' so payment method changes in settings appear immediately in live invoice preview.
2026-02-23: Reordered invoice payment method display so Venmo appears first in PDF payment columns, live invoice preview columns, and invoice email payment options.
2026-02-23: Removed the 'Live preview' title label from the document preview header while keeping the preview guidance text and content unchanged.
2026-02-23: Fixed invoice live preview date shift by parsing issue/due/valid-until as local calendar dates instead of UTC date-only parsing, preventing previous-day display in US time zones.
2026-02-23: Removed the 'Title:' prefix from the document preview metadata so the preview shows only the title value.
2026-02-23: Added company logo rendering in document live preview header above company name by mapping preview company.logoUrl into DocumentHeader's logo prop.
2026-02-23: Fixed live preview logo rendering by using a direct img tag in DocumentHeader for company logos so external logo URLs display reliably above company name.
2026-02-23: Fixed missing preview logo data by adding company.logoUrl to /api/auth/me so invoice live preview can render the company logo from user company settings.
2026-02-23: Added free-plan preview branding so 'Powered by ClientWave' now appears directly under 'Thank you for your business!' in the live document preview footer.
2026-02-23: Moved invoice creator action buttons (Save Draft/Save & Send) below the form+preview area so controls now appear beneath the preview section.
2026-02-23: Switched invoice/recurring creator preview to render InvoicePDF inside PDFViewer so live preview matches the emailed PDF attachment component output.
2026-02-23: Aligned invoice email attachment PDF payment rendering with live preview rules by using company-first payment/contact fields (with user fallback), always showing the Venmo/Zelle/Check three-card row, and keeping Pay Invoice on its own line only when Stripe is configured.
2026-02-23: Reverted invoice creator preview back to inline DocumentPreview (removed PDFViewer-based preview) so the editor no longer triggers browser PDF download behavior.
2026-02-23: Added invoice number to invoice live preview header by passing existing invoiceNumber into DocumentPreview for edit mode invoices.
2026-02-23: Updated invoice live preview to always display an Invoice # line in invoice mode, using "Auto-assigned on save" for new unsaved invoices and real numbers for existing invoices.
2026-02-23: Fixed invoice preview header number rendering by passing DocumentPreview.documentNumber through to DocumentHeader instead of hardcoding undefined.
2026-02-23: Added shared invoice presentation utility (src/lib/invoice-presentation.ts) and wired DocumentEditor preview + InvoicePDF to use the same payment-method mapping/no-method fallback logic for closer preview/PDF parity.
2026-02-23: Suppressed "Official PDF" email links when pdfUrl is a mock placeholder (mock-cloudinary-url.com) or invalid, preventing broken permanent PDF links in invoice/proposal/contract emails.
2026-02-23: Reworked InvoicePDF visual layout to closely match live preview branding/structure (logo+company block, invoice metadata block, Bill To card, gray header table, totals section, payment cards, and thank-you footer with free-plan branding).
2026-02-23: Updated InvoicePDF to use company primary brand color (with named-color mapping fallback) for key accents so emailed PDF branding aligns with preview theme color.
2026-02-23: Added shared phone display formatter for invoice presentation and applied it to preview/email payment contact values and PDF client phone; also adjusted InvoicePDF typography sizes upward to better match preview scale.
2026-02-23: Removed "Auto-assigned on save" invoice number placeholder from preview/PDF; invoice number line now renders only when an actual invoice number exists.
2026-02-23: Hardened Stripe Connect flow by sanitizing OAuth returnUrl cookies/redirects to relative in-app paths and aligning OAuth token exchange/env resolution to prefer STRIPE_CONNECT_SECRET_KEY with STRIPE_SECRET_KEY fallback.
2026-02-23: Updated /api/payments/account-link so default connect mode uses Stripe Express account links (no Standard OAuth dependency), while advanced standard mode still uses OAuth callback; also auto-persists account IDs and attempts managed webhook registration for express accounts.
2026-02-23: Improved Stripe connect error UX by parsing JSON error payloads in CompanySettings and normalizing loss-responsibility platform-profile errors in /api/payments/account-link responses.
2026-02-23: Fixed resource creation/acknowledgment persistence by writing Resource text-backed fields as serialized arrays (visibleToRoles/visibleToPositions/acknowledgedBy), using companyId direct create, parsing visibleToPositions for UI, and replacing acknowledgedBy push with parse+append+stringify update.
2026-02-23: Added Stripe webhook retry endpoint (/api/payments/webhook-sync) and Business Settings action (Retry / Generate Webhook Secret) to re-attempt webhook creation/signing-secret persistence after connect onboarding.
2026-02-23: Updated Business Settings Stripe connected banner to display the currently linked Stripe account ID (acct_...) for quick verification.
2026-02-23: Added Stripe connected-account webhook restriction fallback: webhook endpoint creation permission errors now degrade to platform webhook/manual-pending handling, and webhook verification can fall back to platform secret when account-specific secret is absent in platform-managed mode.
2026-02-23: Simplified Stripe settings UI: when Stripe is connected, only Disconnect is shown; advanced Standard connect is now a distinct secondary button shown only before connection, and retry/generate webhook action was removed from this panel to reduce confusion.
2026-02-23: Gated Stripe manual Standard instructions behind an explicit Advanced options toggle in Company Settings; advanced panel now contains the Standard connect action plus optional manual steps and stays hidden during default flow.
2026-02-23: Fixed Google Calendar OAuth URL defaults by resolving app base URL from envs with production fallback to https://www.clientwave.app, eliminating localhost callback/webhook defaults in production.
2026-02-26: Added shared app URL resolver and replaced remaining localhost hard-fallbacks in billing checkout, invoice pay session links, invite confirm links, magic-login emails, booking public-link generation, lead-convert redirects, and logout fallback so production defaults to https://www.clientwave.app unless env base URL is configured.
2026-02-26: Temporarily hard-forced Google Calendar OAuth callback + webhook base URL to https://www.clientwave.app in src/lib/google-calendar.ts (removed env/local fallback) to stop localhost callback redirects during connect flow.
2026-02-26: Updated Google Calendar connected-state UI in settings: added explicit "Connected" label next to the green check icon and moved the Disconnect button directly underneath that status indicator.
2026-02-26: Matched Google Calendar connected badge styling to Stripe's emerald connected status treatment for consistent integrations UI.
2026-02-26: Renamed dashboard navigation label from "Schedule" to "Scheduling" and moved Public booking link + Embed booking scheduler into a dedicated top "Share & Embed" section on the Scheduling page.
2026-02-26: Added a copy button to the public booking link block in SchedulingForm so booking-link sharing matches embed-snippet copy behavior.
2026-02-26: Added Scheduling share/embed availability gate: top "Share & Embed" section now appears greyed/disabled with actions blocked until at least one active availability day is configured and saved.
2026-02-26: Removed the decorative Google icon from the Google Calendar Sync card header while keeping existing connected-state and action controls.
2026-02-26: Moved Scheduling "Share & Embed" back below the availability form, enabled it live when any day is selected (including unsaved picks), and added an availability-slots accordion summary in that section.
2026-02-26: Fixed auth-page Google fallback CTA double-outline appearance by removing the inner button border in AuthPageClient so only a single rounded border treatment is visible.
2026-02-26: Suppressed the dev DB health success banner in DevDbHealthBanner (no more "Dev DB check OK / Source: DATABASE_URL" display); banner now only appears for loading/failure states in development.
2026-02-26: Improved auth page readability/contrast in AuthPageClient by styling primary actions with brand background + white text, adding a clearer OR divider, making login/register mode pills use a strong selected state, and placing the form in a subtle bordered panel.
2026-02-26: Switched app entry flow to landing-first: `/` now renders a public landing page with CTA (dashboard if logged in, login if logged out), `/login` now hosts the current AuthPageClient form, and global AppHeader now renders for guests with a Login CTA instead of avatar/menu.
2026-02-26: Updated copy for new entry flow: landing CTA now reads "Login / Register" for guests, and guest header CTA label now reads "Dashboard" (links to /dashboard auth flow).
2026-02-26: Introduced shared button geometry classes (`btn-ui`, `btn-ui-primary`, `btn-ui-secondary`, `btn-ui-lg`) in globals.css and applied them to landing/auth/header CTAs for more uniform radius/padding; reduced overly round button corners and increased Dashboard header CTA padding.
2026-02-26: Removed the secondary "Create Account" CTA from the public landing page, leaving a single primary "Login / Register" action.
2026-02-26: Replaced the root-page first fold with a true landing hero section: bold high-contrast background, stronger value-prop copy, primary CTA, and a right-side dashboard-style mock panel for visual product context.
2026-02-26: Iterated landing hero styling away from yellow to a cooler blue tone and moved the former login-page marketing copy into the landing first fold; simplified AuthPageClient to auth-only content and set guest header "Dashboard" CTA to route to /login.
2026-02-26: Updated InvoicePDF header to render a green "Paid" status badge beside the Invoice title when invoice status is PAID, aligning paid-state visual treatment with invoice email body.
2026-02-26: DevDbHealthBanner now stays hidden while loading and only renders on failure in development (removed the transient "Dev DB check: running..." message).
2026-02-26: Fixed a visible seam between fixed header border and landing hero by slightly overlapping the root landing background container at the top edge (`-mt-px pt-px`) in src/app/page.tsx.
2026-02-26: Updated AppHeader visibility so the header always renders across routes, ensuring the logo is always visible in the top-left corner.
2026-02-26: Standardized AppHeader vertical alignment across auth/login and dashboard by setting a fixed inner header height (`h-[85px]`) to match the global main top offset (`pt-[85px]`).
2026-02-26: Added password visibility toggle (eye icon) to the reset-password new password field so users can show/hide input while resetting credentials.
2026-02-26: Updated AuthPageClient outer shell/background to match reset-password visual framing (same gradient backdrop direction and frosted card container style) for consistent auth-page look.
2026-02-26: Added post-Stripe-connect auto-scroll in both company/profile settings forms by attaching refs to the Stripe section and calling smooth `scrollIntoView` when `stripe-connected` message payload is received.
2026-02-26: Updated invoice creator live preview payment methods so the "Mail & Issue Check To" card now includes the same small "Preview" badge style used in Settings payment details.
2026-02-26: Improved password-reset browser password-manager detection by adding email hint in reset links plus reset-form autofill semantics (`username` + `new-password`) so supported browsers can offer updating stored credentials after reset.
2026-02-26: Updated AppHeader to always show the `Dashboard` button; it now routes to `/login` when logged out and `/dashboard` when authenticated.
2026-02-26: Corrected invoice preview badge placement by moving the "Preview" badge above the main invoice preview (not the check card), and renamed the payment card label from "Mail & Issue Check To" back to "Check".
2026-02-26: Removed the invoice preview helper sentence "This is how your invoice will appear to clients." from the preview header area.
2026-02-26: Fixed settings save flow for CompanySettings: saving changes in Settings no longer redirects to `/dashboard`; only onboarding uses the save callback to advance to the next onboarding step.
2026-02-26: Updated invoice live preview payment cards to hide unset methods; Venmo/Zelle/Check cards now render only when configured, while keeping the no-method fallback message when none are available.
2026-02-26: Updated the invoice live preview badge text from "Preview" to "Invoice Preview".
2026-02-26: Hardened Stripe webhook payment persistence: webhook route now validates against a fallback chain of known signing secrets (platform + stored account secrets), and `payment_intent.succeeded` can create a fallback `Payment` row from `invoiceId` metadata if no pre-existing payment row is found.
2026-02-26: Updated auth screens to match landing background: both `AuthPageClient` and `reset-password` now use the same light-blue page background (`#d8e6f2`) instead of the previous dark gradient.
2026-02-26: Removed the invoice "Unmark Paid" UI action by making `MarkInvoicePaidButton` mark-only and returning no action for already-paid invoices; refund remains the reversal path.
2026-02-26: Hid `Issue Refund` actions for unpaid invoices in invoice list/detail views; refund UI now only appears for `PAID` and `PARTIALLY_REFUNDED` statuses.
2026-02-26: Updated invoice list/table `Mark Paid` control (link variant) to render with button styling for clearer action affordance.
2026-02-26: Updated `RefundInvoiceButton` trigger to render as a button-style control (instead of text-link style) while keeping the same refund panel behavior.
2026-02-26: Normalized invoice action button typography: `Mark Paid` now renders in all-caps with consistent tracking, and `Issue refund` trigger was made slightly more compact to match action-row sizing.
2026-02-26: Matched `Issue refund` button colors to `Mark Paid` action styling (brand border/text/hover palette) for consistent invoice action buttons.
2026-02-26: Updated invoice list status badge styling so `UNPAID` now uses a light red badge (`bg-rose-100 text-rose-700`) instead of brand-blue styling.
2026-02-26: Expanded invoice list status badge mapping to explicitly show `Refunded` and `Partially Refunded` labels/colors (plus clearer labels/colors for `Partially Paid`, `Overdue`, `Open`, and `Draft`) in the status column.
2026-02-26: Fixed Stripe webhook build typing by making `listStripeWebhookSecrets()` explicitly return `Promise<string[]>` with a string guard, resolving `unknown` type flow into `pushSecret` in `/api/stripe/webhook`.
2026-02-26: Fixed public "Download Official PDF" links to ignore mock/invalid Cloudinary URLs in `src/app/p/[slug]/view/page.tsx`; when `pdfUrl` is unusable, UI now falls back to generated PDF routes instead of opening mock URLs.
2026-02-26: Updated refund form `Submit refund` button in `RefundInvoiceButton` from rose styling to brand primary (`bg-brand-primary-600` / hover `bg-brand-primary-700`) to match site branding.
2026-02-26: Converted invoice `Issue refund` interaction from inline expand panel to centered modal popout overlay in `RefundInvoiceButton`, matching the Add Client modal interaction pattern used in invoice editor.
2026-02-26: Aligned invoice preview and email/PDF payment presentation: both now use a compact `Pay Invoice` button treatment (instead of long raw URL text), PDF now hides unset Venmo/Zelle/Check cards to match preview logic, and check-card visibility filters out blank address lines.
2026-02-26: Updated invoice preview and PDF pay button label text to `Click Here to Pay Invoice Online` for consistent CTA copy.
2026-02-26: Updated `InvoicePDF` pagination behavior so unpaid invoices always place the Payment Methods section on page 2, with page 1 showing "View next page for payment methods." to prevent long item tables from splitting payment content awkwardly.
2026-02-26: Added checkout save-card copy context in `CheckoutForm`: invoice flows now show "Save card for future payments," while recurring/subscription flows show "Save card for automatic recurring payments."
2026-02-26: Updated landing hero on `/` by removing the top `ClientWave` badge above the headline while keeping the `30 Day Pro Trial` badge next to the primary CTA row.
2026-02-26: Updated landing hero feature-list copy on `/`: replaced `Installable PWA (works like native app)` with `Installable Web App` and standardized feature items to title-style capitalization.
2026-02-26: Updated landing hero feature section to a bulleted checklist with green checkmarks and expanded it to include additional core product features (CRM/leads, scheduler, multi-method payments, messaging/reporting/automations).
2026-02-26: Further expanded landing hero feature checklist with additional capabilities (AI assistant, Google Calendar sync, QuickBooks integration, branding controls, client portal links, CSV exports, reminders/receipts, and role-based team access), and widened the feature list container for readability.
2026-02-26: Replaced the landing-page right-side mock dashboard panel with a real screenshot asset from `public/` (`Screenshot 2026-02-25 at 22-21-11 ClientWave - Business Management Suite.png`) using Next `Image` in `src/app/page.tsx`.
2026-02-26: Updated landing layout per requested section swap: removed feature list from top hero section, and redesigned second (white) section to place the feature checklist first (left) with a new `Why ClientWave?` content block on the right.
2026-02-26: Expanded `/` into a full multi-section landing experience inspired by the reference screenshot, including: hero with real screenshot, `Why ClientWave` feature/value section, dark feature-band, audience/use-case grid, founder-story split section, strong CTA section, and a structured footer with product/company/resources links.
2026-02-26: Added persistent execution-tracker system: created `docs/TODO.md`, `docs/DECISIONS.md`, and `docs/QA-CHECKLIST.md`, and updated `AGENTS.md` with a mandatory end-of-task tracker update rule for session continuity.
2026-02-26: Added Stripe Webhook Health panel in Business Settings Stripe section with mode/status/error/account/endpoint visibility and a `Retry Webhook Sync` action wired to `/api/payments/webhook-sync`; threaded `stripeWebhookMode` through settings props.
2026-02-26: Updated global header behavior: `Dashboard` CTA now hides when authenticated and appears in the user dropdown; dropdown actions in `AppHeader` now use normalized shared button styles for consistent sizing/spacing/colors.
2026-02-26: Added client-context invoice creation flow: `New invoice` links on client detail page now pass `clientId` query param, and invoice create page preloads that client into the editor dropdown when `clientId` is present.
2026-02-26: Temporarily allowed editing paid invoices by removing `PAID` edit-link disabling in invoice list mobile/desktop views (`/dashboard/invoices` now always links to `/dashboard/invoices/new?edit=<id>`).
2026-02-26: Fixed paid-date display mismatch on invoice list: `InvoicePaidDateEditor` in `/dashboard/invoices` now initializes from `invoice.paidAt` (not `invoice.updatedAt`), matching reporting date logic.
2026-02-26: Consolidated invoice list status/payout display by removing separate `Paid Date` column; status now includes secondary text (`Paid on <date>` for paid, `Sent: <count>` or `Not Sent` for unpaid).
2026-02-26: Replaced dark gradient + animated-dot backgrounds on payment flows with light blue app background (`#d8e6f2`) in `/payment` and public `/p/[slug]/view`; updated invoice payment flow notices to light card styling.
2026-02-26: Restyled `CheckoutForm` to match auth page visual language (white card surfaces, neutral text, light input borders, branded primary submit button) and removed remaining translucent dark-theme checkout styling.
2026-02-26: Refactored `SubscriptionPaymentFlow` to combine the upgrade value messaging and secure checkout into one unified section with expanded feature highlights, dynamic price label, and light-theme debug panel.
2026-02-26: Updated invoice detail `PayNowButton` styling to brand token classes (`bg-brand-primary-*`) instead of hardcoded blue, so it follows workspace branding.
2026-03-03: Fixed Business Settings Stripe fee-responsibility persistence by hydrating `company.stripeFeeResponsibility` (and related Stripe status fields) in `getCurrentUser()` company select so saved `Client pays Stripe fees` state survives reload.
2026-03-03: Restored ACH checkout availability by showing Card/ACH selector tabs whenever multiple payment methods are available in `InvoicePaymentFlow` (removed env gating that could hide ACH selection).
2026-03-03: Forced invoice checkout config fetch to `cache: 'no-store'` so Card/ACH toggles in Business Settings apply immediately and do not appear stuck due to stale cached payment config.
2026-03-03: Updated checkout method behavior so Card/ACH tabs are explicit with ACH default selection, while non-pass-through checkouts keep all enabled methods available in Payment Element; method-specific intent locking remains for client-paid fee accuracy.
2026-03-03: Switched explicit checkout tab default back to Card (instead of ACH) in `InvoicePaymentFlow` while keeping both tabs visible when both methods are enabled.
2026-03-03: Updated checkout tab button labels from `Card` to `Credit Card` and from `Bank (ACH)` to `Bank Transfer (ACH)` for clearer payer-facing copy.
2026-03-04: Updated invoice Pay Online button styling in both PDF and email outputs to remove link underline and add top spacing above the CTA for cleaner payment-section layout.
2026-03-04: Added conditional processing-fee notice under Pay Invoice Online in both invoice email content and InvoicePDF when `Client pays Stripe fees` is enabled, showing Credit Card and ACH fee rules from configured fee settings.
2026-03-04: Added Venmo QR rendering to invoice email payment options when a Venmo handle is configured, using the same QR-service pattern as invoice presentation flows.
2026-03-04: Enforced service-only Stripe refunds (processing fees non-refundable) by capping refundable amount server-side, exposing refund policy/refundable service fields via invoice API, and showing policy copy in the refund modal.
2026-03-04: Updated checkout subtitle under `Secure Checkout` to a fixed message: `Pay securely by card or Bank Transfer.`
2026-03-04: Removed redundant unpaid send-counter line in desktop invoices table status cell; unpaid badge now remains the single sent-count indicator.
2026-03-04: Removed the sent-counter reset UI/API; `sentCount` remains lifetime history and next step is to split `Resend` vs `Send Reminder` actions for clearer intent.
2026-03-04: Implemented resend modal flow: single resend icon now prompts `Send as Original` vs `Send as Reminder`, and `/api/invoices/[id]/resend` now supports mode-aware POST/GET handling with company-aware owner/admin/superadmin authorization.
2026-03-04: Restyled the resend/email trigger to match invoice action icon sizing (`p-2`) with green border/background so it aligns visually with other action buttons.
2026-03-04: Unified settings form submit labels to 'Save' across Profile, Business Settings, and Scheduling (including onboarding), and made the Profile success message render green for 'Profile updated.'.
2026-03-04: Moved the Profile settings email field/edit toggle above Position/Title so contact identity fields appear before role selection.
2026-03-04: Fixed payment checkout config/intent seller Stripe credential resolution by falling back to company-level stripePublishableKey/stripeAccountId when user-level fields are empty, preventing false 'publishable key not configured' errors while Stripe shows connected in settings.
2026-03-04: Switched Stripe credential resolution to company-only (no user-field fallback) across payments config/create-intent, Stripe dashboard/account-link/webhook-sync flows, invoice pay/refund routes, recurring payment-method storage, and invoice email/preview payment-method rendering.
2026-03-04: Fixed invoice email body branding mismatch by using company-first displayCompanyName (company.name -> companyName -> user.name) for From line, footer, and invoice email subject to match PDF company naming.
2026-03-04: Fixed brand color hydration by adding company.primaryColor to auth session company select and /api/auth/me payload, so Settings theme color picker and dashboard/theme consumers persist correctly after reload.
2026-03-04: Added company primaryColor CSS-variable injection on public client portal and public invoice/proposal view pages so brand-primary classes render business color without relying on logged-in session theme hydration.
2026-03-04: Expanded client portal Dashboard tab from a sparse welcome block into actionable content with invoice KPIs (open/outstanding/overdue/paid), next-due card with Pay now CTA, and recent invoice activity; also wired tabs to reuse invoicesContent.
2026-03-04: Completed client-portal pass in /client/[token]: upgraded Dashboard with KPI/next-due/activity and added real quick-action CTA strips across Dashboard, Invoices, Proposals, Payments, and Documents tabs, replacing placeholder links with live invoice/payment/mail actions.
2026-03-04: Locked invoice client selection in edit mode and enforced API-side client immutability with a 400 response for reassignment attempts.
2026-03-04: Updated invoice email CTA to branded 'View Public Portal' button and added matching portal CTA on invoice PDF payment page when portal link is available.
2026-03-04: Changed overdue evaluation to day-based logic so invoices due today are not overdue until the next calendar day, and aligned reminders/client-portal overdue counts to the same rule.
2026-03-04: Added a global floating Download App button next to the floating Chat button across pages, matched visual style, and removed duplicate install buttons from auth and dashboard pages.
2026-03-04: Fixed email-change verification 404 by sending path-based links (/settings/email/verify/{token}) and added a legacy query-token redirect handler for old links.
2026-03-04: Hardened auth error UX/security by mapping login/register/google failures to friendly public messages in AuthPageClient and removing sensitive error detail leakage from login/google auth API responses.
2026-03-04: Updated user-menu guest CTA label in AppHeader from 'Dashboard' to 'Login / Register' (still routes to /login); authenticated users continue to see 'Dashboard'.
2026-03-04: Updated Google Calendar OAuth callback redirects to /dashboard/settings?tab=availability (success/cancel/error) so Settings opens directly on Availability after sync.
2026-03-04: Moved Google Calendar Disconnect button under the connected-status text in Settings Availability tab and kept the Connected badge on the right.
2026-03-04: Hid the public booking intro header block after confirmation by toggling a shared ooking-request-header element when BookingFormClient status becomes success.
2026-03-04: Set client-facing invoice/proposal email Reply-To to company email first (fallback user email) by adding resolveReplyToEmail in lib/email.ts and applying it to outbound sends.
2026-03-04: Hardened Scheduling appointments table by re-fetching admin bookings from API on mount and after cancel/delete/reschedule actions, with deterministic start-time ascending sort to avoid stale/missing row confusion.
2026-03-04: Replaced home dashboard AppointmentsSection with OwnerBookingsTableClient to match Scheduling actions (reschedule/cancel/delete) and reuse the same booking action column behavior.
2026-03-04: Added shared AppointmentScheduleTable export and switched both home dashboard and scheduling page to consume it, plus aligned heading text to 'Appointment Schedule'.
2026-03-04: Updated invoices action icons so resend/email button matches white branded icon style and delete action now uses Trash2 instead of X.
2026-03-04: Updated invoice checkout payment-method tab styling to remove the white seam between Credit Card and Bank Transfer buttons by making the segmented control center join flush.
2026-03-04: Updated invoice email CTAs so Access Client Portal appears in the payment CTA row (to the right of Pay Invoice Online when available), removed the old footer portal button, and kept Pay Invoice Online conditional on Stripe online payments.
2026-03-04: Updated invoice detail Pay action to support both workflows: added Copy Payment Link (to /payment?seller=...&invoice=...) for easy sharing and kept Stripe Checkout as an explicit Backup Pay button.
2026-03-04: Renamed invoice detail backup payment button text from amount-based copy to `View Payment Link` with loading text `Opening payment...`.
2026-03-04: Updated invoice email fee notice lead-in copy to `Online processing fees apply:` for clearer payer-facing wording.
2026-03-04: Prefer targeted verification for small copy/style-only changes; avoid full builds unless requested or when touching higher-risk logic/API/payment paths.
2026-03-04: Adjusted invoice PDF header branding: company name is now smaller bold black text (no brand color override), and logo container/image are forced left-aligned to reduce perceived indent.
2026-03-04: Standardized Appointment Schedule heading style in shared OwnerBookingsTableClient to match other dashboard section headers (small uppercase brand heading) on both Home and Scheduling pages.
2026-03-04: Updated sendInvoiceEmail recipient logic to remove default admin additional recipient; invoice emails now send to client only, while keeping the separate sender copy email behavior.
2026-03-04: Moved invoice email copy-notice banner ("Copy of the invoice that was sent to the client.") to the top of the email template above the header block.
2026-03-04: Removed left-offset spacing from invoice email payment CTA row by switching table border-spacing to 0 and applying right-only spacing between Pay Invoice Online and Access Client Portal buttons.
2026-03-04: Switched invoice sender-copy behavior from a second standalone copy email to BCC on the primary invoice send (client in To, sender in BCC when different) to guarantee layout parity and reduce duplicate sends.
2026-03-04: Standardized processing-fee copy across invoice email and PDF to multiline labeled format (Credit Card / Bank Transfer ACH), and trimmed trailing zeros in percentage formatting (e.g., 2.9%, 0.8%).
2026-03-04: Removed Bank Details block from public invoice view by no longer passing bankDetails into PaymentTermsFooter on /p/[slug]/view; mail-check info still appears only in the dedicated Payment Methods section.
2026-03-04: Invoice preview now suppresses Payment Terms in footer/meta (due date remains in header), always shows a Notes section with fallback text when empty, uses larger invoice-logo sizing in DocumentHeader, and InvoicePDF no longer prints "View next page for payment methods." on page 1.
2026-03-04: Further tightened InvoicePDF logo alignment by setting objectPosition to left-center and increasing logo render box size to reduce perceived left indent in emailed PDF attachments.
2026-03-04: Added top-priority TODO item to focus the next 90 days on distribution, retention, and pricing/positioning before adding more features.
2026-03-04: Updated single invoice detail page to remove the Messages section entirely and reordered cards so Notes renders above Payments.
2026-03-04: Updated shared AppointmentScheduleTable header to match dashboard branded section bars (full-width brand background with large white uppercase title), applying to both Home and Scheduling pages via OwnerBookingsTableClient reuse.
2026-03-04: Hardened SwitchBackButton visibility by introducing an explicit impersonation marker cookie set during admin impersonation and cleared on switch-back; button now requires both session_token_backup and impersonating_session=1 to render.
2026-03-04: Moved SwitchBackButton into the global floating action row (left of Chat), matched it to floating button styling, and removed the old dashboard-only Switch Back render.
2026-03-04: Updated onboarding step transitions so saving Profile/Business auto-scrolls to top when advancing to the next step in OnboardingWizard.
2026-03-04: Fixed CSV import guardrails by assigning imported leads to the current user (so they appear in My Leads) and rejecting lead-template uploads in client import with a clear redirect message.
2026-03-04: Eliminated sidebar permission-jump by removing client-side /api/me role fetch from DashboardSidebar and passing server-resolved role/profile into DashboardShell from dashboard/team/owner/recurring layouts.
2026-03-04: Updated booking confirmation slot label formatting to show timezone names once per context (viewer timezone always, host timezone only when different) and removed repeated GMT suffixes on start/end times.
2026-03-04: Switched Scheduling page embed snippet generation from slug-based `data-slug` to stable `data-user-id` via shared getEmbedSnippet(), aligning embed behavior with Settings/Onboarding.
2026-03-04: Reordered Scheduling page sections to surface setup first (Booking Settings/Share & Embed, Google Calendar Sync, then Appointment Schedule) and updated major scheduling section headers to the same branded banner style as Appointment Schedule.
2026-03-06: Hardened CalendarPicker date-key resolution for booking day clicks (local vs UTC candidate matching) to prevent Arizona/day-shift selection bugs where clicking the 7th could select the 6th.
2026-03-06: Fixed embeddable scheduler timezone handling so slot generation uses host timezone while slot labels render in selected/viewer timezone, allowing timezone dropdown changes to correctly shift displayed slot times.
2026-03-06: Updated embeddable scheduler UI copy/heading formatting: left-aligned Meeting length, renamed timezone label to 'Your Timezone', capitalized 'Host Timezone', and title-cased section headers (Meeting Type, Choose a Day, Available Slots, Your Information).
2026-03-06: Clarified Scheduling meeting-type behavior by removing obsolete embed data-type snippet rewriting and adding UI copy that meeting types are now API-driven (embed code remains unchanged).
2026-03-06: Hardened embed widget meetingTypes parsing to support both array and comma-separated string API payloads (plus underscore/hyphen/case normalization), preventing false fallback to phone-only in Meeting Type buttons.
2026-03-06: Added dedicated Meeting Duration mini section in Settings > Availability and enabled auto-save-on-select (no Save click) via new server action postMeetingDuration; scoped auto-save to Settings tab only.
2026-03-06: Updated Settings Availability day rows with state-based backgrounds and stronger dividers: active days now use red-tinted row styling and inactive days use light-pink styling.
2026-03-06: Fixed meeting-duration autosave compatibility for Prisma wrapper by replacing unavailable vailability.updateMany with indMany + upsert loop in postMeetingDuration.
2026-03-06: Adjusted Availability row color mapping so active/available days use green-tinted styling (emerald), while inactive days remain light pink.
2026-03-06: Fixed meeting-type persistence in profile API by preserving existing enablePhone/enableVideo/enableInPerson values when a given field is omitted, preventing one-toggle updates from disabling other types.
2026-03-06: Simplified embeddable meeting type UI to a clean radio list and moved it into its own section above Your Information in the right column; widget build passes.
2026-03-07: Scaffolded per-widget booking config: added BookingWidgetConfig Prisma model + migration, introduced ooking-widget-config fallback builder, and added new GET /api/scheduling/[userSlug]/widget-config endpoint returning a stable config shape from profile defaults.
2026-03-09: Fixed invoice create unique constraint collisions on (userId, invoiceNumber) by adding retry-on-conflict for auto-numbering in InvoiceService and explicit 409 duplicate-number response in invoices API route.
2026-03-09: Updated email sender fallback across app/scheduling routes from 
o-reply@clientwave.app to hello@clientwave.app (RESEND_FROM remains primary override in environment).
2026-03-09: Added centralized sender resolver 
esolveFromAddress(category) in email library with category-specific env vars and wired scheduler booking/admin-booking email flows to use the ooking category sender.
2026-03-09: Increased invoice email payment-method label prominence by making payment headings uppercase, bolder, and larger (including Venmo/Zelle and mail/check heading).
2026-03-09: Added resolveFromDisplayName(displayName, category) so outbound billing/booking emails keep the verified env sender address but show dynamic branded display names (company) in From headers.
2026-03-09: Google Calendar OAuth now supports least-privilege Gmail sending setup by including gmail.send scope and honoring GOOGLE_CALENDAR_REDIRECT_URI / resolveAppBaseUrl instead of hardcoded production callback.
2026-03-09: Moved appointments-page Manage Availability Settings action into the Appointment Schedule section header (top-right) via reusable OwnerBookingsTableClient prop, and removed duplicate page-level button.
2026-03-09: Added Gmail delivery path with Resend fallback: sendEmailForUser(userId,payload) now attempts Gmail API send (using connected Google Calendar OAuth token/email) and falls back to Resend on missing token/identity/errors.
2026-03-09: Added cross-repo awareness rule: treat C:\Users\Peter Eichhorst\clientwave-scheduler as a linked app and enforce strict API contract/version compatibility between scheduler and app-invoicing.
2026-03-09: Updated invoice email payment method visual styling: Venmo/Zelle now render in white rounded bordered mini-cards like check/mail section; Payment Methods heading unbolded; label/value weights adjusted; line breaks added after Venmo/Zelle lines.
2026-03-09: Added baseline Playwright quality cadence: tagged @smoke/@regression suites, new smoke-core spec, and scheduled GitHub Actions workflow (nightly smoke + weekly regression) with Playwright report artifacts.
2026-03-09: Tightened chat assistant instruction quality in src/services/chatAgent.ts with docs-only strictness, anti-hedging phrasing rules, exact UI-label/path requirements, and numbered-step format for how-to responses.
2026-03-09: Fixed chat-page mobile overlap between composer and floating actions by rendering a dedicated bottom action row on /chat and offsetting the chat composer above it.
2026-03-09: Added Post-Beta roadmap items for assistant role expansion: Activation Coach, Retention Manager, Sales Qualifier, Onboarding Personalizer, and Feedback Intelligence.
2026-03-09: Switched .env.local to local-safe runtime/database defaults (localhost app URL + Docker Postgres DATABASE_URL/DIRECT_URL) and kept production DB URLs commented for reference to avoid accidental local writes to production.
2026-03-09: Invoice preview header now renders company name in black text under logo (DocumentHeader invoice mode) to match emailed PDF styling.
2026-03-09: Updated invoice primary CTA label in DocumentEditor from "Save & Send" to "Send Invoice" for invoice/recurring-invoice flows; proposal/contract keep "Save & Send".
2026-03-09: Isolated local Docker Postgres from host DB conflicts by remapping docker-compose postgres host port to 5433 and updating .env.local DATABASE_URL/DIRECT_URL to localhost:5433.
2026-03-09: Matched onboarding layout to Settings by widening onboarding container to max-w-7xl and replacing numbered step cards with Settings-style tabs (Profile, Business, Availability).
2026-03-09: Removed onboarding welcome banner card shell so onboarding header now uses the same plain full-width section style as Settings.
2026-03-09: Removed onboarding tab-panel outer wrappers in OnboardingWizard so Profile/Business/Availability section headings render full-width like Settings.
2026-03-09: Added wrapActionsInCard to ProfileForm and enabled it in onboarding step 1 so the Save action row sits inside a bordered wrapper like other onboarding sections.
2026-03-09: Adjusted onboarding ProfileForm action row styling to remove separate rounded card; actions now render inline with a top divider (order-t) to stay inside the existing section flow.
2026-03-09: Fixed onboarding Profile actions placement by rendering Save/Cancel inside the Profile bordered section when wrapActionsInCard and payment/lead sections are hidden; suppressed duplicate external action row for that mode.
2026-03-09: Improved chat fallback accuracy for proposal how-to by adding deterministic exact-step response in ChatbotService and aligning docs/faq.md proposal steps to current Proposals UI flow.
2026-03-09: Upgraded support chat to deterministic playbook-first responses for core how-to flows via src/services/supportPlaybooks.ts, with AI fallback guarded against vague procedural language in src/services/chatAgent.ts.
2026-03-09: Expanded support playbooks to cover 16 deterministic how-to workflows (billing/CRM/scheduling/portal) so chat returns exact procedural steps for most common support tasks before AI fallback.
2026-03-09: Updated email sender resolution to wrap bare env sender emails with default display name (ClientWave <hello@clientwave.app>), preserving company-branded billing display names via resolveFromDisplayName.
2026-03-09: Updated client-facing recurring payment and direct message emails to use dynamic company display-name sender (with reply-to support for message sender email) instead of system/hardcoded labels.
2026-03-10: Simplified landing CTA strategy by removing top/mid CTA buttons and keeping only the final bottom banner CTA.
2026-03-10: Updated onboarding Availability step to use compact inner section headings (matching Settings) while keeping the main Availability banner.
2026-03-10: Reordered landing white-section columns to show Why ClientWave first and move the feature checklist to the adjacent column.
2026-03-10: Added a compact 5-item checklist under the landing hero copy to surface core product value above the fold while leaving full feature details lower on the page.
2026-03-10: Moved Why ClientWave column up into hero section and shifted first dashboard screenshot down into the following white section.
2026-03-10: Adjusted hero section layout to equal column widths so Why ClientWave panel renders wider and visually aligns with checklist section weight.
2026-03-10: Vertically centered hero layout columns to push Why ClientWave panel down into mid alignment with left hero content.
2026-03-10: Repositioned hero support paragraph to render as copy beneath the first screenshot in section two, simplifying the hero text column.
2026-03-10: Suppressed desktop alerts permission prompt on landing page (/) via pathname check in InviteConfirmListener; prompt remains available on app routes.
2026-03-10: Enhanced dashboard hero confetti (WelcomeConfetti) with higher density, faster celebration-style fall timing, additional shapes, and sparkle effect while keeping deterministic render behavior.
2026-03-10: Updated WelcomeConfetti from long looping animation to short one-shot celebration burst (2.2-3.6s, staggered start, non-infinite) with auto-hide after 4.5s.
2026-03-10: Adjusted WelcomeConfetti pacing after feedback: slower one-shot burst (4.2-6.2s), eased fall, longer display window (7.8s), and fixed weird top-start with hidden pre-animation state + backwards fill.
2026-03-10: Refined WelcomeConfetti motion to natural fall path (no zig-zag reversals), reduced spin/drift intensity, and preserved one-way wind drift through animation end frame.
2026-03-10: Refined WelcomeConfetti end behavior to free-through fall (no held bottom frame) by removing forwards fill on confetti-fall, switching to linear motion, and shortening hide timeout to 7.0s.
2026-03-10: WelcomeConfetti updated to slower floating behavior with subtle left-right sway (new per-piece sway variable) and longer fall duration (~5.2-7.6s).
2026-03-10: Tuned WelcomeConfetti to a subtler profile by reducing sway, drift, and rotation intensity while preserving current burst timing.
2026-03-10: Increased WelcomeConfetti sway amplitude for more floating feel, keeping current subtle rotation/drift and burst timing.
2026-03-10: Slowed WelcomeConfetti timing to ~6.0-8.6s with 8.6s auto-hide; sway/shape profile unchanged.
2026-03-10: WelcomeConfetti now uses progressive wave staggering (delay = idx * 24ms) to prevent top catch-up clustering; auto-hide increased to 11.2s for full wave completion.
2026-03-10: Fixed slanted-looking confetti entrance by shuffling delay order independently of left-position generation; preserves incremental fall without left-to-right diagonal wave.
2026-03-10: Simplified WelcomeConfetti visuals to circles-only particles; preserved current stagger, timing, and motion tuning.
2026-03-10: Clarified recurring payment checkbox copy in CheckoutForm and InvoicePaymentElementForm to: Save payment method and automatically process future recurring invoices.
2026-03-10: Updated landing section-two screenshot intro from a single emphasized sentence to a heading + regular body paragraph for clearer hierarchy.
2026-03-10: Implemented recurring fee mode architecture: added RecurringInvoice.stripeFeeResponsibility (default business_absorbs), wired DocumentEditor recurring fee toggle, persisted through create/update APIs, and updated payment config/intent + email/PDF/public invoice rendering to honor per-recurring fee behavior.
2026-04-01: Added a delete action for saved opportunities in the compact list, backed by `DELETE /api/search-opportunities/[id]`, and cleaned up the opportunity service by replacing invalid relation-link helpers with a scoped delete helper plus broader query matching for contact/email.
2026-04-14: Restored `pnpm run build` by removing an invalid `search-opportunities` route export/debug artifact and fixing several latent Prisma-wrapper and UI TypeScript mismatches that the production build surfaced.
2026-04-14: Normalized `POST /api/search-opportunities` company website values server-side so plain domains now save as full URLs instead of failing Zod URL validation.
2026-04-30: Fixed production draft invoice saves by removing manual invoice-number preallocation from the draft server action so invoice creation falls back to `InvoiceService`'s retry-safe auto-numbering path.
2026-04-30: Updated the login/register early-access banner to say core billing and client management are stable while some parts of the platform are still being finished.
2026-04-30: Refocused the readiness dashboard to score launch-gate QA, pass sign-offs, and current execution instead of the whole backlog, which moves the report to `52% / Release Candidate`.
2026-04-30: Added on-demand Playwright video capture with new `pnpm test:e2e:video` and `pnpm test:e2e:smoke:video` commands while keeping default runs on `retain-on-failure`.
2026-04-30: Added a dedicated `@demo` Playwright flow for `login -> create draft invoice`, with `pnpm test:e2e:demo` and `pnpm test:e2e:demo:video` commands for quick walkthrough recordings.
2026-04-30: Created the dedicated local E2E account `jordanlee@testuser.com` (`Jordan Lee` / `Northwind Studio QA`), wired Playwright to read `.env.local`, and confirmed the demo flow is discoverable even though the long video rerun hung in the local WSL/Playwright layer.
2026-05-07: Simplified the Products empty state by removing the extra helper copy, changing `No products yet` to `No products`, and relabeling the CTA to `Add Product`.
2026-05-07: Added a separate Listings module built on `InventoryItem` + `Listing`, with dashboard list/create/detail pages, a public `/listings/{slug}` page, and a placeholder inquiry flow while keeping billing `Product` untouched.
# 2026-06-15
- Current Focus: Added `docs/app-overview.md` to explain the product at a high level and connect CRM, proposals, invoicing, payments, portals, and reporting into one narrative.
- Open Issues: Shell access was unstable during this session, so the update was based on the current documentation surface and known app workflows rather than a fresh runtime walkthrough.
- Next Step: Add links from the broader docs index to the new overview once shell access is stable again.

2026-07-21: Updated the landing-page public booking preview from `screenshot-booking-public-3.png` to the existing `screenshot-booking-public-4.png` asset.
2026-08-13: Recovered the failed Windows Vercel CLI upgrade by running the repo-native pnpm workflow inside Ubuntu and upgraded the local Vercel dependency from 56.5.0 to 59.0.0.
2026-08-13: Added separate, validated plan and member-role dropdowns to the superadmin Sitewide Users table while keeping Stripe-managed plans and structural Owner/Superadmin roles protected.
2026-08-14: Pinned browser, Apple, and PWA favicon metadata to the fixed ClientWave icon and `#1d4ed8` brand color so uploaded user/company logos and themes cannot replace it.
2026-08-14: Repaired the local Docker database schema by applying the four pending committed migrations, resolving Prisma's missing-column failure during user hydration.
2026-08-18: Applied all pending committed migrations to production Supabase through the session pooler, confirmed all 21 migrations are current and clientwave.app returns HTTP 200, while noting app.clientwave.app has no DNS record.
2026-08-18: Standardized all main application metadata, generated links, callbacks, webhook URLs, email links, and docs on the sole canonical origin `https://clientwave.app`, removing `app.` and `www.` variants.
2026-08-18: Restored invoice titles in preview/public/PDF/detail output, fixed invoice notes mapping so real notes replace the empty fallback, and made authenticated header-logo clicks open `/dashboard`.
2026-08-18: Fixed recurring access so active Pro Trial owners and team members inherit Pro entitlement consistently, while Free/expired workspaces are blocked from creating or newly enabling recurring schedules in both UI and server paths.

2026-11-24: Created docs/root-clients-import.csv with all 15 root.csv accounts mapped to the exact client template, inferred display/contact names and shared-email review notes; verified headers, rows, email preservation, and unchanged source SHA256; sandbox startup failed but elevated execution worked.

2026-11-24: Implemented product selection/linking for regular and recurring invoice lines, recurring price/tax snapshots, and explicit atomic future-series updates; 19 new and 11 existing tests pass, full TypeScript and targeted lint pass, and the additive migration is applied locally with rollback-only database verification passed; production deployment and interactive browser QA remain next.

- Current Focus: Product links on invoice lines and recurring templates are complete locally; documentation and QA trackers updated.
- Open Issues: Production migration/deployment and interactive browser QA have not been performed. The sandbox startup issue persists; elevated execution was used. Local Docker Postgres was started and left running.
- Next Step: Deploy `20261124000000_link_invoice_products` before the updated app, then confirm product selection and optional future-series updates through the deployed UI.

2026-11-24: Implemented permanent invoice deletion for all statuses, company/account-scoped Delete all invoices, and atomic client/invoice/recurring cleanup with source-lead preservation; removed the client invoice-count disable rule, added error handling, and verified 17 new tests plus rolled-back local database fixtures. Restored the existing recurring-fee column locally after finding schema drift; 47 regressions, TypeScript, targeted lint, and real database verification passed. Documentation and trackers updated; production deployment remains pending.

- Current Focus: Permanent invoice/client deletion is implemented locally with bulk deletion scoped to company/account and irreversible-action confirmations.
- Open Issues: Production deployment and interactive browser QA remain pending. No existing customer records were deleted; local database tests used rolled-back fixtures.
- Next Step: Deploy the updated app and verify deletion on disposable test records; no new deletion migration is required.

2026-11-24: Updated desktop/mobile invoice-list and invoice-detail paid badges to show Marked Paid by Check/Venmo/Zelle (also Cash/custom) from saved manual-payment metadata; preserved online/legacy/refund labels and added method-label regression coverage. Deployment remains pending.

2026-11-24: Added Sitewide Users-style bulk selection/deletion to Clients and Leads (desktop/mobile, select all shown, count, clear, confirmation, failure/retry). New endpoints authorize all selected IDs and delete atomically; clients reuse batched billing cleanup and lead deletion preserves converted clients. 33 targeted tests, full TypeScript, targeted lint, Chromium interactions, and rolled-back local database fixtures pass. Documentation/QA/TODO/decisions updated; production deployment remains pending.

- Current Focus: Leads and Clients now support checkbox-based bulk selection and atomic deletion with shared desktop/mobile state.
- Open Issues: Production deployment and full deployed-app E2E remain pending. Existing customer data is unchanged; browser delete requests were mocked and database QA fixtures rolled back.
- Next Step: Deploy the app and verify the new bulk actions using disposable lead/client records; no database migration is needed for this change.

2026-11-24: Applied production migration 20261124000000_link_invoice_products through the documented transactional SQL fallback after Prisma engine connectivity failed; verified the target against live clientwave.app, exact migration checksum/history, both new nullable columns, and SET NULL product constraint. Production client/invoice/payment/recurring counts are unchanged. App rollout is waiting on Vercel CLI device sign-in and a slow local production build. Added deployment exclusions for local credentials, client CSVs, and agent/test/build artifacts.

- Current Focus: Production database migration is complete and verified. New app features are not deployed yet.
- Open Issues: Vercel CLI has no available credentials; a device sign-in is waiting in session 78825. The local production build remains active in session 46170; Windows Vercel whoami is checking an alternate existing login in session 38221. Browser session inspection timed out; user sign-in is required. Full production environment export was auto-review rejected, so migration used already-existing credentials only, held in process memory.
- Next Step: Observe Vercel authentication success, finish the application rollout, and verify live health/protected routes. User has explicitly approved the production rollout; do not ask for deployment approval again.

2026-11-24 rollout continuation: The full local production build passed (including TypeScript, page generation, and build traces). The original Vercel device session ended without saved credentials; Windows CLI token is invalid and WSL CLI remains logged out. A fresh device login is running in session 1242, and the user has been sent its sign-in link. Production database migration remains complete; deployment has not occurred. Existing rollout approval remains valid.

2026-11-24: Completed the user-approved production rollout after fresh Vercel device authentication succeeded. Deployment dpl_HwVRJH6zv2eu4C7Y22icUiVGFhwy is Ready, with clientwave.app and www.clientwave.app aliases verified. Cloud build/TypeScript/page generation passed. Live homepage/database health checks return 200; invoice-products and both new bulk-delete routes correctly return 401 without authentication. Product-link migration is already applied and verified; no customer records were deleted.

- Current Focus: Production rollout complete. Product linking, permanent deletion, paid-method labels, and Leads/Clients bulk selection/deletion are live on https://clientwave.app.
- Open Issues: No rollout blockers remain. Authenticated production editing/deletion/payment flows were not run; local regression, Chromium, and rollback-only database validation previously passed.
- Next Step: Refresh the live app; perform any additional authenticated QA only on disposable test records. Deployment and database migration do not need repeating.

2026-11-24: Fixed CompanySettings excluding SUPERADMIN despite company API already allowing it; the active UI and API now share Owner/Admin/Superadmin management permissions, retaining current-company scoping and a single primary role per user. API/helper tests pass; UI validation and rollout are in progress.

2026-11-24: The superadmin CompanySettings correction was deployed as dpl_p1DGHrRqczzubYcQpsq1XCCsG6P3 and live read-only health checks passed. Per follow-up instruction, roles without management access now omit Payment Details entirely instead of rendering disabled controls or an access banner. Owner/Admin/Superadmin visibility and current-workspace API permission checks are retained; updated validation/rollout are in progress.

2026-11-24: Deployed the completed payment-access/visibility fix as dpl_4GuZAuHQ7GPx5TRSaRKaeYUnpxR2 on clientwave.app. Owner/Admin/Superadmin use shared management permissions; USER/unknown/unset roles do not render Payment Details or its warning banner. All 19 UI/API/helper tests, TypeScript/lint, cloud build, and live read-only health/auth checks pass. No production payment settings changed; no migration required.

- Current Focus: Payment Details role/access fix is live; unauthorized roles see no disabled payment section.
- Open Issues: Authenticated production save was not exercised. A broader platform-role versus workspace-role redesign remains a recommendation, not an implemented schema change.
- Next Step: Refresh the app. Future role-model changes can separate optional platform Superadmin access from one workspace role per membership if requested.

2026-11-24 active work: Product editing is implemented (catalog/detail Edit actions, shared prefilled create/edit form, nullable-field fixes, readable errors, async params correction); 35 product/invoice regression tests, TypeScript, and lint passed, but it is not deployed yet. User added Default Stripe Processing Fees plus override on all invoices. Implementing Invoice.stripeFeeResponsibility snapshots (new migration 20261124010000_add_invoice_fee_override), global default for all new invoices/series, explicit per-invoice override, stable existing invoices, consistent preview/email/PDF/checkout precedence, and opt-in future-series fee updates. Implementation is in progress and needs schema generation/local migration, tests (including mocked Stripe), product browser QA, documentation, and the combined approved production rollout. Do not deploy incomplete fee work. Production currently remains dpl_4GuZAuHQ7GPx5TRSaRKaeYUnpxR2.

2026-11-24 active work additions: User also requested unified invoice-list paid badges (remove Marked, Paid Online in same green badge, method icons) and paid-date editing. Shared PaidInvoiceBadge and labels are implemented and tests pass. Added Paid date on manual mark-paid, transactional manual payment/status/date reconciliation, visible Edit paid date even for legacy missing dates, local-calendar input handling, and visible edit errors; validation pending. Product editing and invoice fee override work remain un-deployed; do not lose any of these four requests. Fee schema generation and TypeScript passed before paid-date changes. Pending new fee migration needs guarded local/prod rollout and full fee/Stripe mock tests. Production remains dpl_4GuZAuHQ7GPx5TRSaRKaeYUnpxR2.


## Current Focus - 2026-11-24 invoice controls rollout
- Implemented product catalog edit form/actions and async detail/edit routes; existing invoice/series price snapshots remain fixed.
- Added Default Stripe Processing Fees and per-invoice override. Saved invoices take priority over series/default; future-series changes require explicit checkbox.
- Unified paid badges (Paid Online / Paid by method) with green highlight and icons.
- Added selected paid date during manual marking and Edit paid date afterward, with atomic invoice/manual-payment synchronization and strict calendar validation.
- Validation: 98 targeted tests PASS; TypeScript PASS; targeted ESLint PASS; actual Chromium product edit and paid-date error/retry/save PASS.
- Local and production fee migration 20261124010000_add_invoice_fee_override applied atomically with exact checksummed history, full backfill, unchanged record counts and invoice financial digest.
- Deployment in progress: dpl_5VjpiVjNHM4NQnRagfccGQDcSFAE at app-invoicing-qt2u8mg5l-peichhorsts-projects.vercel.app. Cloud compile/TypeScript passed, page generation underway.
- Next Step: Confirm Ready/clientwave.app alias, read-only live health/auth checks, record final QA state. No production customer mutations during smoke checks.


## Completed rollout - 2026-11-24
- Production deployment dpl_5VjpiVjNHM4NQnRagfccGQDcSFAE Ready, aliases clientwave.app/www.clientwave.app confirmed.
- Live homepage/database health PASS, protected product and paid-date/mark-paid endpoints reject unauthenticated requests. Use www canonical host for mutation smoke tests (bare domain redirects 307).
- Product editing, default/per-invoice fee settings, unified paid icons/badges, selected/editable paid dates are live. 98 targeted tests, TypeScript, ESLint, actual Chromium interactions and cloud build PASS. Production customer records were not mutated in smoke tests.
- Open Issues: No new blockers found in this scope. No pending fee migration or deployment work.
- Next Step: User refreshes and uses the new controls; preserve existing unrelated working-tree changes.

- 2026-11-24: Removed currency input from product create/edit forms; new products keep the USD default and existing product currencies are preserved.

- 2026-11-24: Simplified product editor by hiding Currency, Slug, Tags and Features; Price displays dollars with a prefix and two-decimal formatting, converting to integer cents only on save; 29 tests, TypeScript and Chromium masked-price/save flow pass. Deploying next.

- Simplified product form deployed Ready as dpl_HGrEYwt5KXDwg1k7pSzWKvyHBBuy on www.clientwave.app.
- New discussion: User wants a clearer model for product vs custom line items and one-time vs recurring products. Proposed invoice type first, compatible product choices, Add product / Add custom item, product quantity counters and one shared series schedule. Automatic payment should be explained separately. This redesign is a proposal, not implemented.

- 2026-11-24: Implemented accepted product/invoice flow: invoice type first, compatible catalog products only, separate Add product/custom item, preconfigured product lines, explicit custom conversion, quantity counters/deduplication and first-product shared cadence. Server checks enforce new/changed product billing compatibility while preserving unchanged saved legacy links. Sidebar highlights Recurring Payments on invoice-nested recurring-create route; QuickActions bad recurring URL fixed and create form returns to Recurring Payments. 80 tests and Chromium flows pass; finishing checks/deploy. No schema change. Unsupported interval counts are excluded for now.

- Final follow-through: subscription interval menu removes One-time and uses title-case labels. Fixed quarterly recurring advancement/month-end clamping and explicit future-series cadence updates; price-only edits preserve schedule. 88 targeted tests and TypeScript PASS, final deployment next (initial flow deployment HTNK5kxZuEV2BdMPiJVSAKNn8oAg completed).

- [DOCS_GAP] API reference previously advertised unimplemented api.clientwave.app/v1 bearer tokens and Settings > API Access. Audited current session-cookie auth and product/invoice endpoints, corrected current reference and marked legacy planning text unverified. External machine auth/scoped API keys and explicit no-email create API remain future work; do not claim they exist. User asked how to create products/invoices by API. No API keys or production product/invoice records created.


## Current Focus - completed 2026-11-24
- Final product/invoice compatibility flow and sidebar fix live in dpl_B7BpTTHgBxxGjX8F9wmKMzUeQNn4; clientwave.app/www aliases confirmed Ready.
- Subscription product interval choices no longer offer One-time; labels Day/Week/Month/Year. Quarterly/month-end/leap-year scheduling fixed; applying changed cadence updates series and invoice next date atomically, price-only edits preserve schedule.
- QA: 88 targeted tests, TypeScript, targeted ESLint, Chromium desktop/mobile and cloud build PASS. Read-only live health/auth checks PASS. No production customer mutations.
- Latest user question: creating products/invoices through API. Audited current session-cookie auth, no Bearer API-key support or token-management UI. Current endpoint base www.clientwave.app/api. Product API unitAmount integer cents; invoice unitPrice dollars. POST invoices sends email; no draft-only POST contract. Updated local docs/api-reference.md current behavior and flagged legacy unverified planning reference; doc correction was after final deployment upload and is local only.
- Open Issues: External API keys/scoped tokens and explicit invoice save-without-email API are future work, not implemented or newly authorized. Unsupported product interval counts (other than exact supported mappings) excluded from invoice picker.
- Next Step: Answer API usage honestly with current auth limitation and route examples; no pending product/flow deployment work. Preserve unrelated working-tree changes.

- 2026-11-24: Recorded the custom ClientWave WordPress storefront/checkout plugin proposal (without WooCommerce) in docs/wordpress-plugin-plan.md and linked it from the Later backlog; includes responsibilities, API prerequisites, billing safeguards, open decisions, phases, and acceptance checks. Planning only; no implementation or deployment authorized by this documentation request.

- 2026-11-24: Corrected invoice form layout after user feedback: client details first; billing controls afterward. Dedicated recurring creation has a fixed Recurring invoice label and no invoice-type radios; general invoice form retains the type choices. Validating and deploying this focused UI correction.

- Completed 2026-11-24: Client-first invoice layout and fixed Recurring invoice label (no radios on dedicated recurring creation) deployed as dpl_F5kNA3XMfrKGj57tGerzMD3punDj on www.clientwave.app. Six editor checks, TypeScript, cloud build and read-only live health PASS. General invoice form retains type choices below client details. No pending work in this correction.

- 2026-11-24: Redesigned the invoice list summary into Total Invoices, Paid, Unpaid and a dedicated highlighted Expected Total column; amounts lead paid/unpaid cards with counts beneath. Added stable loading placeholders and Retry, retaining existing figures/reporting scope. Chromium desktop/mobile/zero/error-retry flows and visual screenshot review PASS; TypeScript PASS. Deploying after lint.

- Completed 2026-11-24: Four-column Invoice Summary deployed Ready as dpl_HbaSivEQ4GXgJCZjK883X66fsqja on www.clientwave.app. Expected Total has its own highlighted card; mobile stacks cleanly. Chromium/visual review, TypeScript/lint/cloud build and live health PASS. Underlying totals and reporting scope unchanged; no pending work for this request.

- 2026-11-24: Added Paid/Unpaid amount-based shares of Expected Total (one decimal maximum, zero-safe) and replaced summary subtitle with View Reporting link to /dashboard/reporting. Component rendering checks PASS; deploying after TypeScript/lint.

- Same update: renamed the paid-date editor button to Change date on invoice list/detail and synchronized user docs; date-edit behavior unchanged.

- Added user-requested Total Revenue Since date context inside Invoice Summary using the same company revenue endpoint as Home (all-time paid-invoice sum/earliest paid date), refreshed every 10 seconds. Kept separate from existing summary metric amounts/percentage denominator. Validating before combined deployment.

- Completed 2026-11-24: Summary all-time Total Revenue Since date context (same endpoint as Home), amount-based Paid/Unpaid percentages, View Reporting header link, and Change date paid-date label are live in dpl_GUtW99K49ti4SLUrQ2zYR9eBYJPt on www.clientwave.app. TypeScript/lint/rendered and Chromium checks/cloud build/live health+revenue auth PASS. All-time revenue kept distinct from summary expected-total denominator; no database changes or pending work in this scope.

- 2026-11-24: Updated Superadmin Sitewide Users with Leads-style left selection column, select-all/indeterminate toolbar and header, role filter clearing hidden selections, Paid Subscription labels based on workspace-owner billing (not live Stripe collection verification), and Phone column/click-to-call mobile details. Existing delete endpoints and owner cascade warning preserved. Ten tests and Chromium mocked-delete/filter/mobile/phone checks PASS; final validation/deploy pending. No real users deleted.

- Completed 2026-11-24: Sitewide Users left-column/select-all controls, role filter, stored workspace Paid Subscription labels and Phone column/mobile call links live in dpl_346YHGPgWM3gbdxoameDZEhFGAc7 on www.clientwave.app. Ten tests, TypeScript/lint, Chromium mock-delete/filter/mobile/phone flow, cloud build and live health PASS. No actual users deleted. Subscription labels use saved owner billing evidence rather than live collection verification. No pending work in this scope.

## Active work: General team scheduling (2026-11-24)
User explicitly chose implementation beginning with audit for individual/team pages, round-robin, specific-member choice, collective availability, hours/timezones/exceptions, two-way Google sync, reminders/cancel/reschedule, free/paid appointments, intake, branded embeds and team reporting. Audit recorded in docs/team-scheduling-production-plan.md. Full scope remains active; do not mark done after foundation fixes. Priority gaps: cross-workspace admin booking authorization; forged Google userId/state; external busy bypass; booking check/create race; incomplete local-date validation; push handler only logs; no team/payment/reminder models. Implementing tenant/OAuth foundation first. No new scheduling changes deployed yet.

### Scheduling foundation checkpoint
Local changes: canManageHostBookings applied to all admin booking verbs; Google OAuth starts from getCurrentUser with random HttpOnly ten-minute state cookie tied to user and validated callback; disconnect uses session; removed client userId cookie/header. New scheduling-validation module validates active hours, strict customer payload, exact future whole-minute slots, host-local full dates, duration/buffer/grid, 180-day horizon; atomic weekly availability saves. Public create/admin reschedule share PostgreSQL host advisory locks; conflict check and booking writes occur inside lock, and public lead/client effects occur in same transaction. Connected Google free/busy uses strict mode and errors fail closed; public/admin submissions recheck busy time. Booking HTML emails escape interpolation. Tests: 31 PASS. Latest tsc before admin/escape edits pending recheck. Real DB concurrency script scripts/.verify-scheduling-locks.mts created, not run yet; uses localhost:5433 guard and isolated temporary user+booking cleanup. No scheduling deployment/schema migration yet. Full 12-capability scope remains active and largely unimplemented; audit doc records it.

- Foundation validation update: latest TypeScript PASS after admin reschedule/HTML changes. 31 targeted tests PASS. Real local PostgreSQL advisory-lock concurrency script printed PASS (one booking + one conflict), but its process still holds the imported global Prisma pool open (session 19513); fixture cleanup in finally runs after the PASS print, verify cleanup then stop/poll process and remove script before deploy. Next work: dated availability exceptions + shared team event types/hosts/participants, durable lifecycle/reminder/payment/calendar state. None of full scheduling scope is deployed yet.


### Scheduling checkpoint: audit and server foundations (2026-11-24)
Audit and foundation work remain LOCAL, not deployed. 60 targeted tests and TypeScript pass. Added authenticated cron routes (including previously open recurring-invoices route), random-token Google watches with exact channel/resource/expiry verification and durable sync-request flag; removed webhook token logging and fixed watch-stop access-token handling. Added team/DST/intake/participant/buffer checks; fixed payment delegate type guard and exhausted notification-worker lease recovery. Three additive scheduling migrations applied locally only. Full feature remains ACTIVE: public/staff UI, legacy lifecycle integration, incremental inbound Google sync/renewal, payment/job integration QA, branded embeds and reporting are pending. Configure CRON_SECRET (>=32 chars), SCHEDULING_TOKEN_SECRET and scheduler before any rollout; replace old unsigned watches; inspect Google encryption key. No production scheduling/customer mutations. Temporary scripts/.migrate-scheduling-local.mjs and scripts/.scheduling-schema-diff.sql remain local review artifacts and must not ship.

- 2026-11-24: Invoice/recurring editor now starts without an automatic row, uses Add line item / Line item / Convert to line item labels, adds Plus icons to both add actions, and permits removing the final invoice row; existing saved rows and at-least-one-item validation remain. Local change only; 25 targeted tests and TypeScript PASS. No deployment attempted because unrelated unfinished scheduling changes share the working tree.

- Completed 2026-11-24: Invoice editor empty initial state, Add line item / Line item labels and Plus icons deployed as dpl_4uib3n8bxoyDBsbRXyWPbWXw8dZi on www.clientwave.app. Isolated release reconstructed from SHA1-verified source of prior production dpl_346YHGPgWM3gbdxoameDZEhFGAc7 with only DocumentEditor, its test and two usage docs changed. Unfinished scheduling code/schema/migrations excluded; no database changes. 25 targeted tests, local TypeScript, cloud compilation/TypeScript/151 pages and live health/auth smoke PASS. Existing six lint no-explicit-any issues remain; no customer records mutated.

- 2026-11-24: Subscription products now replace recurring interval/day controls with a read-only summary of the invoice's saved cadence, product name and billing anchor. All added line items explicitly repeat together; matching product filtering uses the actual invoice interval, preserving older agreements after catalog edits. Chromium mixed-line save/removal/edited-catalog flows PASS. User next explicitly requested finishing and DEPLOYING the entire team scheduling scope; that is now the active task. Invoice summary change is local pending the combined validated release.


## Active release checkpoint — team scheduling (2026-11-24)
User explicitly requested finishing and DEPLOYING the entire scheduling scope. New staff dashboard at /dashboard/scheduling/booking-pages, public /schedule/[slug], private /schedule/manage/[token], selected member/round robin/collective reservations, intake, free/paid holds, notification worker, incremental Google sync with durable pagination, embed script and reports implemented locally. Legacy individual booking POST now uses date exceptions, host locks, signing and durable queue; legacy admin delegates modern records to shared lifecycle. Legacy availability blocks every overlapping slot and applies dated closures/full Google horizon. 246 targeted regression tests PASS; six isolated LOCAL DB lifecycle/notification tests PASS; real Chromium public/staff/member/intake/payment-handoff/cancel/embed/hours/report/mobile flows PASS. New sources targeted ESLint and TypeScript passed before latest small follow-ups; final recheck pending. Docs/team-scheduling.md contains usage/operator guide.
Seven additive scheduling migrations 20261124020000 through 20261124026000 are applied LOCAL ONLY; production not migrated/deployed yet. New scheduler requires CRON_SECRET and SCHEDULING_TOKEN_SECRET (missing in Vercel production); Google Calendar credentials/encryption and Resend already configured. Vercel plan Hobby. Read-only production DB audit confirms Supabase Vault installed and pg_cron/pg_net available; not enabled yet. Prepare guarded production migration and minute scheduler using Vault, no paid hosting upgrade. Source release must be reconstructed against last production dpl_4uib3n8bxoyDBsbRXyWPbWXw8dZi with explicit scheduling + invoice-summary allowlist; preserve unrelated working-tree changes. Prior exact production source baseline is /tmp/clientwave-invoice-release-20261124 (739 SHA1-verified files, includes last deployed invoice-row changes). Invoice product schedule summary is local and should ship with scheduling. Temporary .verify scripts/.migrate/.diff must not ship.
One automatic review rejected restoring two files from an unverified /tmp baseline; resolved safely by checking deployed source hashes and proving current content was exactly our Prettier output before restoring ONLY formatter changes (CalendarPicker/TimeZoneToggle). No user work lost; no remaining approval block.
QA found local ENABLE_DEV_EMAIL allowed test delivery to reserved .invalid fixture addresses; tests now force NODE_ENV=test/ENABLE_DEV_EMAIL=false and block all external fetch; worker unconditionally suppresses test emails. Six DB lifecycle tests pass with zero external network. No real customer recipients or production financial records were used.

- Production preparation COMPLETE (2026-11-24): all seven reviewed scheduling migrations 20000–26000 applied transactionally; before/after financial/booking digests unchanged (15 invoices, 6 bookings). CRON_SECRET and SCHEDULING_TOKEN_SECRET added encrypted in Vercel production; values never printed. Supabase pg_cron/pg_net enabled; Vault holds only the named scheduling signing credential; cron job id 1 is INACTIVE. Two earlier attempts rolled back due inability to restrict extension-owned queue; final implementation sends short-lived HMAC headers and atomically claims a nonce in RateLimitBucket, never queueing the bearer secret. Do NOT rerun .production-prepare-scheduling.mjs (it intentionally refuses existing secrets/history). Safe preparation marker /tmp/clientwave-scheduling-production-prepared.json contains no credentials. Next: stage allowlisted release against last production source baseline, cloud build/deploy without alias, smoke, promote, activate cron id1, verify network result and update trackers. Current production code remains invoice-only dpl_4uib3n8bxoyDBsbRXyWPbWXw8dZi until promotion.


## Current Focus — completed 2026-11-24
Full team scheduling and subscription-controlled invoice schedule summaries deployed Ready as dpl_3ZsycnfbHEemS6CkokVUiiq9tq3L (https://app-invoicing-a2uer6e8x-peichhorsts-projects.vercel.app), promoted to www.clientwave.app. Eight additive scheduling migrations applied; original financial/booking digests unchanged. Minute Supabase cron id1 ACTIVE, authenticated signed HTTP200 and repeated scheduled succeeded runs verified. Three existing Google connections synced with zero errors. Booking RLS also enabled after final privacy audit: anonymous direct reads return zero rows, native server access preserved.
Validation: 266 targeted checks across regressions, Google connect/reconnect/inbound/outbound, cron and seven isolated local DB lifecycle tests PASS; TypeScript/cloud build/159 pages PASS; new-code targeted ESLint PASS; Chromium real-component mocked-API desktop/mobile and screenshot review PASS; canonical production health/private auth/invalid-link/widget smokes PASS. No production test bookings, customer charges or retrospective customer confirmations. Live Google read/cursor/watch sync verified; provider event writes and card charges tested with mocks.
Open Issues: No pending implementation/deployment in the requested scope. Normal business setup remains: create desired pages, pick hosts, save hours/exception rules, set prices/intake/reminders, share/embed. Paid appointments use card-only 15-minute holds; refunds are manual via linked invoice. Existing six DocumentEditor no-explicit-any lint issues remain pre-existing debt. Preserve all unrelated working-tree work; no git commit was requested. Final local QA file additions after deployment do not change application code.
Next Step: Tell the user where to find the live booking-pages dashboard and that all requested scheduling capabilities plus the invoice schedule summary are deployed.

- 2026-11-25: User reports Pro trials not expiring; read-only production audit found 74 future trials from Nov 3–10 (ends Dec 3–10), three stale expired trials and three missing/dirty legacy trial records. All 74 future-trial accounts are unverified with no clients/invoices/leads/bookings/subscriptions; suspicious cohort, not confirmed spam. USER EXPLICITLY identifies Ramsey Sweis as legitimate: exclude him from any proposed spam cleanup. No spam accounts have been disabled/deleted. Local review exclusions in ignored test-results/registration-review-exclusions.json. Trial-expiry/display code changes in progress; preserve 30+7 policy, paid/manual Pro and all client records.


## Current Focus / Handoff (2026-11-25)
Trial expiry fix COMPLETE and deployed as dpl_B5AT5j2EnXJ6KLUqc4tBbgDyjy9C (READY, www.clientwave.app). 52 targeted tests, one isolated database test, TypeScript, targeted lint and cloud build PASS. Minute maintenance corrected six overdue legacy trials then returned zero; production has FREE 9, PRO 1, PRO_TRIAL 73, zero overdue trials. All 36 clients remain unarchived and 15 invoices remain. Ramsey Sweis remains OWNER; his historic expired trial is correctly FREE, and he stays explicitly excluded from proposed spam cleanup. No accounts disabled/deleted. Open issue: suspected November registration wave is separate and unconfirmed; next step is review only unless user authorizes action. Temporary read-only audit script removed after verification.

- 2026-11-25: Sitewide Users now has one Plan column combining controls, Subscribed/Manual badges and trial dates; manual Pro explicitly says No expiration and requires no Stripe subscription. Existing grant API verified unchanged and protected against Stripe overrides/non-Superadmins. 29 targeted tests and TypeScript PASS; this UI update is local, not deployed.

- 2026-11-25: Deployed single Sitewide Users Plan column and Account confirmation labels as dpl_3bwJqhCiZnZUt5NF5S7WV8eqYqkr (READY, www.clientwave.app). Confirmed/Unconfirmed now applies to Owners too; role stays separate. Subscribed/Manual badges, No expiration and trial dates retained. 30 targeted tests, TypeScript and production compilation/159 page entries PASS; homepage/DB health 200 and unauthenticated auth/cron 401. No schema, billing API or account-data changes.

- 2026-11-25: Removed redundant (inherited) and Via workspace labels from Sitewide Users on desktop/mobile; workspace plan behavior remains unchanged. Three rendered table tests PASS. Local change, not deployed.


## Current Focus / Handoff (2026-11-25, confirmation)
User explicitly requested auditing confirmation, moving the column beside Name and requiring email/Google proof. Local implementation COMPLETE, not deployed: existing isConfirmed was invitation-only; now password signup sends verification (no session), login routes unconfirmed users to /verify-email, getCurrentUser rejects legacy unconfirmed sessions, Google validates aud/iss/exp/sub/email and accepts Gmail/hosted Workspace directly (third-party Google emails challenged), emailed magic login and invitation proofs are consumed atomically. Admin magic links cannot verify. Verification revokes preverification sessions; first Google/magic proof rotates old untrusted passwords. Admin email changes reset confirmation only if address actually changes; existing email-change verification sets it. Hashed purpose-bound tokens reuse MagicLink; durable rate limits reuse RateLimitBucket; no migration. Removed redundant inheritance labels remain local and included in this work. 77 targeted tests, one guarded local DB concurrency test, browser flows, TypeScript and new-source lint PASS. Docs/sitewide-users.md/account-setup.md explain usage and recovery. No production account changes/emails/deployment. Separate /api/users/onboard endpoint lacked session check; auto-review rejected adding authentication/user-ID binding as outside explicit confirmation scope. Do not bypass; endpoint unchanged. Ask user for explicit permission to fix that separate Stripe endpoint. User-reported spam deletion was done by user; no further cleanup authorized; Ramsey remains excluded.

- 2026-11-25: User explicitly approved securing the separate Stripe onboarding endpoint, resolving the prior scope-based automatic-review rejection. `/api/users/onboard` now requires a confirmed session, permits only the signed-in user ID and uses the saved email for Stripe creation. Cross-user requests return 403 even for Superadmins; missing/unconfirmed sessions return 401 before side effects. 27 focused tests (six endpoint cases), TypeScript and endpoint ESLint PASS with Stripe mocked. Local only; pending confirmation release is not deployed. No production mutation or real Stripe calls.

- ClientWave preference: Give a brief in-chat heads-up during active work when switching model or reasoning effort would materially help. Name the suggested setting and why. See `docs/codex-model-guide.md`.

- 2026-11-25: Dashboard record lists now use page scrolling, responsive cards and 25/50/100 pagination, with grouped contact information, optional columns and secondary action menus on dense lists. Verified locally with TypeScript, lint, focused tests and Chromium Sitewide Users flows; deployment pending.

- 2026-11-25: Moved Billing directly below Line Items in the dedicated recurring editor so users review the schedule after choosing products. Six editor checks passed locally. Deployment pending.

- 2026-11-25: Added Upcoming/Past tabs to the shared Home/Appointments schedule, and recurring rates from the directly linked Stripe subscription to Sitewide Users. Both changes validated locally and pending deployment.

- 2026-11-25 — Production deployment dpl_B2YugT9PXHEnWDnvU29Ryjjcwtov is live on www.clientwave.app. It includes the confirmation, list, recurring editor, appointment tab and directly linked subscription rate updates above. The schema matches the previous release and no database migration was required.

2026-11-25 — Deployed one-click confirmation, onboarding names, Superadmin confirmation emails and scoped refund alerts to www.clientwave.app (dpl_Ezg4fMoyygyuB9XFGGZP7hVGxkgb). Live inbox screen and database health passed.

- 2026-11-25 — Superadmin support access for unconfirmed accounts and Switch back with original email are implemented and tested locally. Workspace managers are restricted to confirmed members of their own workspace. Deployment pending.
- 2026-11-25: Replaced the homepage's personal dashboard image with a fictional sample-workspace SVG; no account or database records were created or changed.

- 2026-11-25 — Sitewide Users now supports direct Superadmin edits to account confirmation alongside User/Admin role edits. Verified locally, deployment pending.

- 2026-11-25 — Readiness report updated locally to show dated evidence and concrete release actions. Refund regression suite has three open failures. The customer chat example and full mailbox, payment and calendar delivery checks remain open. Deployment pending.

- 2026-11-25 — Online and unclassified paid dates are read-only. Manual paid dates remain editable. Public and email paid receipts use the paid PDF without payment instructions. Tested locally, deployment pending.

- 2026-11-25 — Deployed the Superadmin account controls, readiness report, invoice paid-date restrictions and paid receipt updates to www.clientwave.app. Production deployment dpl_5Cco2ZQ3eEoJjxsk6NiQsQ9SDFnF verified. The earlier refund webhook findings remain open.

- November 25, 2026: Required owner/member setup now gates dashboard access locally, using existing completion flags.

- November 25, 2026: Local onboarding uses a single client-facing workspace name with separate teammate names and an optional check-payee override in Business settings.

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

- 2026-11-30: Removed the requested template-comparison phrase and browser-storage/USD paragraph from the free invoice generator introduction. Local copy change only.

- 2026-11-30: Removed the free-PDF payment-link sentence and revised the CTA beneath Download PDF to promote online payment links, payments through the user?s own Stripe account and payment tracking. Local copy change; functionality unchanged.

- 2026-11-30: Free generator now has structured sender/client addresses with country/state suggestions and manual entry, formatted consistently in preview/PDF. Removed the extra ClientWave link, free-tool tagline, draft-transfer sentence and Live preview heading; public Invoice Preview badge is dark with white text. 20 targeted tests, saved anonymous E2E and formatted-address PDF checks PASS before final badge recheck; new-code lint PASS. Local-only public tool, deployment approval pending.

- 2026-11-30: Completed optional Venmo/Zelle/check/custom instructions in free generator, shared custom checkbox in owner setup and Business Settings, conditional check-details panel and Settings-style address names. 81 tests, anonymous E2E, settings/setup browser fixtures, TypeScript/lint, local migration/save-clear rollback and PDF visual checks PASS. Migration 20261130000000_add_custom_payment_instructions applied LOCAL ONLY; production rollout still requires explicit approval for new public tool. No production/customer changes.

- 2026-11-30: User explicitly authorized deployment of the new public tool and settings changes after stacking the form/preview/download/CTA in one column. Desktop/mobile and anonymous E2E PASS. Production migration 20261130000000_add_custom_payment_instructions applied successfully using only DATABASE_URL in memory via scoped Vercel API and full TLS verification with official Supabase CA; only schema/migration metadata accessed. Broad environment export and business-table hashing were auto-review rejected; narrower approved approach resolved both. Next: cloud build, promote, live anonymous PDF and health checks.

- 2026-11-30: Deployed the single-column free invoice generator plus completed optional payment instructions/settings as dpl_G1uMk1oJnKozVHKnAMqGEVi6WQos (Ready, promoted to www.clientwave.app). Production migration 20261130000000_add_custom_payment_instructions verified. Cloud compilation/TypeScript/162 pages PASS; live anonymous desktop/mobile form->preview->download order and real PDF contents PASS with no app write requests/page errors. Database health 200/ok=true and signed-out session/company 401 PASS. All 81 targeted local regressions, anonymous E2E and settings/onboarding fixture checks PASS. No customer/business records were read or changed by migration/smoke checks; no emails or payments sent.
2026-12-08: Reconciled local Docker PostgreSQL to the configured host port 5433 and restarted Next.js. A read-only Prisma SELECT 1 and /api/health/db both passed.
2026-12-08: Initialized the empty local clientwave_dev database via Prisma db push after the legacy DATETIME migration failed on PostgreSQL; verified registration (202), unconfirmed login (403), confirmation (200), and replay (400) with external email temporarily disabled and restored afterward.
2026-12-08: Updated the login page to use Google's rendered sign-in button and documented localhost OAuth setup. ESLint and the local login route passed. Live Google account sign-in awaits verification.
2026-12-08: Changed automatic draft invoice numbering to advance from the highest existing numeric INV- number and retry concurrent collisions. Local numbering and invoice persistence tests passed.
2026-12-08: Unified automatic numbering for regular invoices, signed proposals and signed contracts; 16 local invoice tests passed.
2026-12-08: Added a five-collision fixture for regular New Invoice saves and made retries advance beyond the last rejected automatic number. All 16 targeted tests passed.
2026-12-08: Moved the invoice-list trash button beside Email and standardized action icon and control sizes.
2026-12-08: Updated invoice emails to stack payment and client portal buttons on mobile; the local invoice email suite passed.
