# TODO

Last Updated: 2026-07-14

## Onboarding improvements (2026-12-09)

### Now

- [x] Keep the owner name screen focused and move custom payment instructions to a skippable second step. Owner ? Engineering. Status ? Implemented locally.
- [ ] Give owners one clear dashboard action after setup. Ask what they want to do first and use their choice to offer **Create an invoice**, **Set up bookings**, or **Invite a teammate**. Owner ? Product and Engineering. Status ? Planned.

### Next

- [ ] Add a dismissible checklist for optional setup. Derive completed items from saved settings and deep-link directly to Payments, Branding, Scheduling, and Team. Keep the invitee path focused on the profile and the work they were invited to do. Owner ? Product and Engineering. Status ? Planned.
- [ ] Test signup through first successful action on mobile and desktop. Cover password verification and resend, Google signup, invited members, skipping payments, and returning after an interruption. Measure setup completion and first successful action using event counts without collecting names or payment instructions. Owner ? Engineering and QA. Status ? Planned.

### Later

- [ ] Review completion and time to first action by signup path. Improve the step with the most drop-off and retire the old wizard after confirming it has no callers. Owner ? Product and Engineering. Status ? Planned.

## 30-Day Execution Plan (Production Readiness + Launch)

### Week 1 (Days 1-7): Payment + Data Reliability
- [ ] Run and verify DB migrations in staging, then production (including invoice `UNPAID -> OPEN` normalization)  
  Owner: Eng | Status: Planned
- [ ] Execute webhook reliability pass: successful payment, partial refund, full refund, replay/retry behavior  
  Owner: Eng | Status: Planned
- [ ] Add webhook failure visibility (logs + alert channel + owner notification path)  
  Owner: Eng | Status: Planned
- [ ] Close QA checklist items for billing/status consistency  
  Owner: Eng | Status: Planned

### Week 2 (Days 8-14): Security + Release Gate QA
- [ ] Add/verify auth and payment endpoint rate-limiting and hardened public error responses  
  Owner: Eng | Status: Planned
- [ ] Validate cookie/session/security settings in production domain context  
  Owner: Eng | Status: Planned
- [ ] Run full `docs/QA-CHECKLIST.md` release-gate sweep and resolve blockers  
  Owner: Eng | Status: Planned
- [ ] Add high-value regression tests for critical flows (login, create/send/pay/refund invoice)  
  Owner: Eng | Status: Planned

### Week 3 (Days 15-21): UX Polish + Trust + Conversion
- [ ] Ensure invoice preview/email/PDF parity is fully stable across payment methods and branding  
  Owner: Eng | Status: Planned
- [ ] Add trust/proof blocks on landing (outcomes, payment trust, reliability cues)  
  Owner: Product/Design | Status: Planned
- [ ] Standardize cross-app button sizing/radius/padding tokens for visual consistency  
  Owner: Design/Frontend | Status: Planned
- [ ] Resolve any remaining dashboard/scheduling UI flicker or loading-jump issues  
  Owner: Frontend | Status: Planned

### Week 4 (Days 22-30): Launch Ops + Revenue Motion
- [ ] Stage rollout to limited cohort and monitor conversion + failure metrics daily  
  Owner: Founder/Product | Status: Planned
- [ ] Finalize support runbook (failed payments, refund disputes, OAuth issues, webhook outage)  
  Owner: Ops/Support | Status: Planned
- [ ] Lock pricing/positioning updates and publish clear ROI messaging for paid plans  
  Owner: Founder/Product | Status: Planned
- [ ] Ship 90-day growth operating cadence (acquisition, retention, pricing experiments)  
  Owner: Founder/Product | Status: Planned

### 30-Day Exit Criteria
- [ ] Billing reliability confirmed (payments/refunds/webhooks) with no P1 issues for 7 consecutive days  
  Owner: Eng | Status: Planned
- [ ] Full QA checklist pass with no unresolved release blockers  
  Owner: Eng | Status: Planned
- [ ] Launch funnel baseline tracked (signup -> first invoice -> first payment)  
  Owner: Product | Status: Planned
- [ ] Public launch decision made with go/no-go notes recorded  
  Owner: Founder | Status: Planned

## Now
- [ ] Investigate the full-refund webhook case that exits before updating the payment. Check the two refund amount assertions against the database field type and repeat the full Stripe test-mode lifecycle. Owner: Engineering | Status: Open (local readiness run, 2026-11-25)
- [x] Align recurring-invoice access for Pro Trial team members and enforce the entitlement server-side  
  Owner: Eng | Status: Done
- [x] Restore invoice titles/notes across document surfaces and route authenticated logo clicks to Dashboard  
  Owner: Eng | Status: Done
- [x] Standardize the production application origin on `https://clientwave.app`  
  Owner: Eng | Status: Done
- [x] Keep the ClientWave favicon and browser theme color fixed across all routes and customer branding  
  Owner: Eng | Status: Done
- [x] Add safe plan and member-role dropdowns to the superadmin Sitewide Users table  
  Owner: Eng | Status: Done
- [ ] Priority #1: Review code for bugs and regressions in current workspace changes  
  Owner: Eng | Status: Planned
- [x] Switch EchoThread Opportunity Search saves from leads into the dedicated Opportunities table/list with filters and actions  
  Owner: Eng | Status: Done
- [x] Add an internal Readiness Dashboard page (`/dashboard/readiness`) that auto-computes progress from `docs/TODO.md` + `docs/QA-CHECKLIST.md` with basic visual charts  
  Owner: Eng | Status: Done
- [x] Expand readiness reporting with export actions (JSON/CSV/print), QA trend-over-time, and auto-parsed `Now` blockers panel  
  Owner: Eng | Status: Done
- [x] Establish baseline Playwright smoke/regression automation with tagged suites and scheduled CI execution  
  Owner: Eng | Status: Done
- [ ] Revenue Priority: Execute a 90-day growth plan focused on distribution (consistent customer acquisition), retention (low churn and clear ROI), and pricing/positioning (charge for value, not just access)  
  Owner: Founder/Product | Status: Planned
- [ ] Verify Stripe webhook reliability end-to-end (payment success, refund, DB status sync)  
  Owner: Eng | Status: Planned
- [ ] Ensure invoice preview and emailed PDF stay in parity for payment-method visibility and layout  
  Owner: Eng | Status: Planned

## Next
- [ ] Phase 3: Add the first approved website-discovery provider, deterministic query builder, and blocked-domain filtering on top of the new website-search campaign models  
  Owner: Eng | Status: Backlog
- [ ] Wire `pnpm audit:invoice-totals` into a scheduled production check with alerting so any future invoice-header drift is detected automatically even if checkout remains protected  
  Owner: Eng/Ops | Status: Backlog
- [ ] Add trust/proof blocks to landing page (social proof, outcomes, security/payment trust cues)  
  Owner: Product/Design | Status: Backlog
- [ ] Standardize button sizing/radius/padding tokens across auth, dashboard, and billing flows  
  Owner: Design/Frontend | Status: Backlog
- [x] Redesign the sales funnel so proposals can be created for leads before conversion, then auto-convert won leads into clients on proposal acceptance/completion while preserving lead provenance for reporting and downstream invoice/client workflows  
  Owner: Product/Eng | Status: Done
- [ ] Add a full Playwright happy-path regression that creates a new user, completes onboarding (logo, profile photo, Mon-Fri 9am-5pm availability), creates a lead, advances through proposal/client/invoice flow, and verifies send-state outcomes end-to-end  
  Owner: Eng | Status: Backlog

## Later
- [ ] Add optional Stripe-fee pass-through setting with compliance-safe labeling and auditability  
  Owner: Product/Eng | Status: Discovery
- [ ] Add “reissue invoice” lifecycle option for refunded flows (policy-dependent)  
  Owner: Product/Eng | Status: Discovery

## Post-Beta
- [ ] Build a compliant lead intake pipeline foundation: source attribution (source, owner, consent), dedupe, qualification scoring, stage automation (New -> Qualified -> Proposal -> Won/Lost), lead-to-client conversion flow, and source-to-revenue reporting  
  Owner: Product/Eng | Status: Planned
- [ ] Add Activation Coach workflows to drive first value milestones (`first client`, `first invoice`, `first payment`) with in-app guided tasks and nudges  
  Owner: Product/Eng | Status: Planned
- [ ] Add Retention Manager workflows (inactivity/churn-risk triggers, targeted nudges, reactivation prompts)  
  Owner: Product/Eng | Status: Planned
- [ ] Add Sales Qualifier automation for chat/lead intent scoring and high-intent escalation to superadmin  
  Owner: Product/Eng | Status: Planned
- [ ] Add Onboarding Personalizer to tailor setup recommendations based on industry/website/profile signals  
  Owner: Product/Eng | Status: Planned
- [ ] Add Feedback Intelligence loop to aggregate support/chat themes into product priority insights  
  Owner: Product/Eng | Status: Planned

## Product invoice linking ? 2026-11-24

- [x] Add product selection to regular and recurring invoices, retain product links and recurring price/tax snapshots, and require explicit future-series updates. Owner: Eng | Status: Complete locally; 30 tests and local database verification passed.
- [ ] Deploy the additive product-link migration before the updated application and perform browser QA in the target environment. Owner: Eng | Status: Next.

## Permanent billing deletion ? 2026-11-24

- [x] Enable deletion of clients with invoices and converted booking-form leads; permanently delete all invoice statuses and add scoped Delete all invoices with explicit confirmations. Owner: Eng | Status: Complete locally; 47 tests and rollback-only database validation passed.
- [ ] Deploy the deletion behavior and perform browser QA using test records only. Owner: Eng | Status: Next.

## Leads/Clients bulk actions ? 2026-11-24

- [x] Replicate Sitewide Users selection controls for Leads and Clients, including mobile, confirmations, scoped atomic deletion, and batched client billing cleanup. Owner: Eng | Status: Complete locally; 33 tests, TypeScript/lint, Chromium interaction checks, and rolled-back database validation passed.
- [ ] Deploy the bulk actions and verify them on disposable test records in the target environment. Owner: Eng | Status: Next.

## Production rollout ? 2026-11-24

- [x] Apply and verify `20261124000000_link_invoice_products` in the production database, with unchanged customer/billing record counts. Owner: Eng | Status: Complete.
- [x] Finish Vercel sign-in and production application deployment; verify live health and feature-route authentication. Owner: Eng | Status: Complete; deployment dpl_HwVRJH6zv2eu4C7Y22icUiVGFhwy is Ready on clientwave.app.

- Production status: The product-link migration and current application changes are deployed. Remaining authenticated browser QA checklist items above are optional follow-up validation, not deployment blockers.

## Workspace payment access ? 2026-11-24

- [x] Share Owner/Admin/Superadmin permissions between CompanySettings and company API; hide Payment Details for roles without access. Owner: Eng | Status: Deployed; 19 tests, TypeScript/lint, cloud build, and live read-only health/authentication checks pass.


### Completed 2026-11-24 (owner: Codex)
- [x] Edit existing catalog products while retaining saved invoice/series prices.
- [x] Default Stripe Processing Fees and overrides on every invoice; explicit opt-in for future series changes.
- [x] Unified green paid-method badges with icons and Paid Online in the status position.
- [x] Select paid date when marking manually paid and edit afterward with synchronized manual payment records.
- [x] Apply/verify production fee migration and deploy; 98 targeted tests, browser interactions, TypeScript/lint, cloud build and read-only live checks pass.

- [x] Simplify product editor: hide Currency/Slug/Tags/Features; show decimal Price with currency prefix and preserve integer-cent storage (Codex, 2026-11-24).
- [x] Implemented product/custom line entry, compatible one-time/recurring product selection, quantity counters, and one shared product-prefilled schedule; automatic payment explained separately (Codex, 2026-11-24).

- [x] Correct Recurring Payments sidebar highlighting and quick action route; subscription product interval menu uses Day/Week/Month/Year without One-time (Codex, 2026-11-24).

- [ ] Future API integration work: scoped/revocable machine tokens and explicit invoice create-without-send contract; replace remaining legacy planning API/SDK claims with verified behavior before advertising external integration support. User has asked for usage guidance, not authorized implementing tokens yet.

## Later: WordPress storefront integration

- [ ] Review and implement the [custom WordPress plugin plan](./wordpress-plugin-plan.md), without WooCommerce. Owner: Product/Engineering | Status: Proposed; plan recorded, implementation not started.

- [x] Sitewide Users: left-column select-all bulk controls, Role filter, stored Paid Subscription labels with inherited coverage, and Phone column; validating production rollout (Codex, 2026-11-24).

## Now: General team scheduling

- [x] Implement and deploy the authorized [team scheduling scope](./team-scheduling.md). Owner: Codex | Status: Live in dpl_3ZsycnfbHEemS6CkokVUiiq9tq3L; all requested modes, lifecycle, Google sync, payments, intake, embeds and reporting shipped with verified minute maintenance.


- Scheduling checkpoint (Codex, 2026-11-24): audit/foundation and initial server engine implemented locally; 60 tests and TypeScript PASS. Next: finish team booking/public management UI and incremental Google sync, then isolated payment/reminder integration QA. Production release remains pending; see the scheduling plan release gates.
- Scheduling release complete (2026-11-24): public/staff pages, member choice, round robin, collective hosts, hours/date exceptions, Google sync, reminders, card-paid holds, intake, embeds and reporting are live. Subscription-controlled invoice schedule summaries shipped in the same release. No pending release work for this scope.


## Now: Trial expiration repair

- [x] Correct stale/legacy trial status, add automatic deadline-based maintenance and effective admin labels, validate and deploy. Owner: Codex | Status: Deployed and verified 2026-11-25; six overdue records corrected, zero remaining. Client data, paid/manual Pro and roles preserved.
- [ ] Registration abuse review: 74 unverified Nov 3–10 accounts have no customer/financial/booking activity. Suspected spam only; no suspension/deletion authorized. Ramsey Sweis is a separate September registration identified by the user as legitimate and excluded from cleanup.


## Now: Account email confirmation
- [x] Audit confirmation writes, place Account confirmation immediately after Name, require password email proof or validated Google-hosted identity, and add verification/recovery flows. Owner: Codex | Status: Local implementation; 77 regression tests, one local DB concurrency test, browser flows and TypeScript PASS.
- [ ] Deploy the confirmation change and validate explicitly authorized mailbox delivery. Owner: Codex | Status: Not deployed; existing unconfirmed users will need verification.
- [x] Secure Stripe `/api/users/onboard` with confirmed-session and same-user checks plus saved email. Owner: Codex | Status: Explicitly authorized by user after initial automatic-review rejection; local implementation validated; 27 focused tests, TypeScript and endpoint ESLint PASS. Not deployed.

## Support reply repair ? 2026-11-30

- [x] Replay supplied customer exchange; fix fallback routing and synchronize pricing/ticketing/support documentation. Owner: Codex | Status: Local tests and TypeScript PASS.
- [ ] Deploy support fix and repeat pricing, ticketing/API and technical-support questions in production. Owner: Codex | Status: Pending; readiness remains reported until live verification.

- [x] Support repair and focused landing page deployed; original six-question production replay PASS (2026-11-30, Codex). Final readiness evidence publication in progress.

- [x] Deploy revised landing page and support-chat fix; replay all six original questions and publish readiness PASS evidence. Owner: Codex | Status: Live 2026-11-30, dpl_9Ltz8pij6DUVZqdNaByaq2i6tctr.

## Free public invoice tool ? 2026-11-30
- [x] Implement anonymous invoice form, shared live preview/PDF and signup CTA. Owner: Codex | Status: Local validation PASS.
- [ ] Deploy and verify anonymous production PDF download. Owner: Codex | Status: In progress.

- Free invoice release checkpoint: implementation and QA complete locally (37 tests + anonymous E2E PASS). Production deployment was rejected by automatic approval review pending explicit user authorization for this new public tool. No live release attempted successfully.

- [x] Implement and locally validate optional free-tool payment methods/custom instructions, saved workspace custom instructions and conditional check details (81 tests plus browser/DB/PDF QA PASS). Owner: Codex, 2026-11-30.
- [ ] Approved production rollout: apply 20261130000000_add_custom_payment_instructions, deploy public tool and settings changes, verify live PDF/settings. Owner: Codex | Pending explicit production approval for new public tool.

- [x] Authorized production rollout complete: schema migration and single-column free invoice generator/payment settings live, dpl_G1uMk1oJnKozVHKnAMqGEVi6WQos. Live anonymous PDF/layout/health checks PASS (2026-11-30).
