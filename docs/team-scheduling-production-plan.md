# General Team Scheduling Production Readiness

Date: November 24, 2026
Status: Live on www.clientwave.app. Full scheduling release deployed and minute maintenance verified on November 24, 2026.

## Audited baseline

| Capability | Current evidence | Required work |
| --- | --- | --- |
| Individual pages | /book/[slug], availability and booking routes | Stable identity resolution, concurrency, strict slot checks, recovery |
| Team pages and member selection | Bookings belong to one user; no shared event-type model | Tenant-scoped team event types, host membership, public choice |
| Round robin | No assignment state/model | Atomic fair assignment among eligible available hosts |
| Collective meetings | No attendee-host reservation model | Intersection availability, reserve all hosts atomically |
| Hours/time zones/exceptions | Weekly Availability rows and User.timezone exist | Central timezone/DST-safe engine; dated exceptions; validation |
| Google Calendar | OAuth/token helpers, free/busy and event creation; push endpoint only logs | Session-bound OAuth state, authenticated push, durable sync mapping/cursors, watch renewal and retries |
| Reminders | Booking confirmations exist; no appointment reminder cron | Durable deduplicated jobs, configurable timing and recovery |
| Cancellation/rescheduling | Admin routes and emails exist | Workspace authorization, public management tokens, atomic conflict checks |
| Free/paid appointments | Current Booking has no payment lifecycle | Checkout holds, invoice/payment references, verified confirmation and expiry |
| Custom intake | Fixed name/email/phone/notes | Versioned question definitions and validated answers |
| Branded embeds | BookingWidgetConfig and embed surfaces exist | Team integration, accessibility/mobile QA, secure messaging |
| Team reporting | Appointment listing exists | Scoped host metrics, status/attendance definitions and reporting UI |

## Priority findings

1. Admin booking GET/DELETE/PATCH accepts elevated roles without checking matching workspace.
2. Google connect/disconnect trusts x-user-id or an editable userId cookie. Callback treats state as a user ID without a session-bound nonce.
3. Booking submission does not recheck external Google busy time; the current free/busy helper returns an empty list on provider errors.
4. Booking conflict checking and creation are separate operations, allowing concurrent double booking. Availability only blocks a booking's start slot, not every overlapping slot.
5. Public booking input can accept past times and non-string fields; weekly validation compares weekdays rather than complete local dates.
6. Google push handler logs the channel token and does not validate it. It does not synchronize changes.
7. Current reminder deployment has only recurring-invoice cron; appointment reminders are absent.

## Implementation phases

- [x] Foundation: workspace authorization, session-bound Google OAuth, strict scheduling input/slot validation, atomic reservations and Google conflict rechecks.
- [x] Availability: shared timezone/DST engine, dated exceptions, buffers and booking limits.
- [x] Team event types: individual, selected host, round robin, collective; management and public pages.
- [x] Booking lifecycle: customer management links, rescheduling/cancellation, intake questions and reminders.
- [x] Payments: checkout holds, verified payment confirmation, refunds/cancellations policy and idempotency.
- [x] Calendar synchronization: durable external event mapping, incremental sync, authenticated pushes, renewal and retries.
- [x] Branded team widgets and performance reports.
- [x] Browser/integration and production smoke validation for all capabilities.

## Release requirements

Preserve existing booking URLs and confirmed appointments. Scope every private operation to its workspace. All hosts in a collective reservation must be available. Concurrent requests must not double-book a host. Payment/webhook/reminder retries must not duplicate charges, bookings or emails. Google outages must not be presented as verified free time. Test daylight-saving transitions, time-zone differences, cancellations, rescheduling, payment failures and calendar changes before calling the full feature production-ready.

## References

- Google OAuth state validation: https://developers.google.com/identity/protocols/oauth2/web-server
- Google Calendar push channels: https://developers.google.com/workspace/calendar/api/guides/push
- Incremental synchronization: https://developers.google.com/workspace/calendar/api/guides/sync

### Foundation progress

Local foundation changes now cover tenant-scoped management, session-bound Google connection state, strict future/local-date/duration/buffer validation, atomic weekly saves, fail-closed connected-calendar checks, locked public/admin reservations, and escaped booking email HTML. 31 targeted tests and TypeScript pass; a real local PostgreSQL concurrency check produced one booking and one conflict from two simultaneous requests. These changes have not yet been deployed. Team event types, exceptions, customer lifecycle, payments, reminder delivery, durable Google sync and reporting remain active work.


## Local implementation checkpoint ? November 24, 2026

The audit and initial hardening are implemented locally. This is not a release of the complete scheduling feature.

### Implemented and checked

- Private booking operations enforce host/workspace permissions; Google connection and callback ownership are session-bound.
- Public booking writes validate full host-local dates, future times, durations and buffers, and serialize conflicting reservations with PostgreSQL advisory transaction locks.
- Connected Google availability fails closed on provider failures; busy requests have a ten-second timeout and malformed intervals are rejected.
- Team configuration validation covers individual, customer-selected member, round robin and collective modes. Server availability includes every reserved participant, host time zones, date exceptions, buffers and intake requirements.
- Google push watches now use random channel IDs and random verification tokens. The webhook checks the exact active channel/resource/token/expiry, excludes tokens from logs and durably records a sync request. This does not yet apply Google changes to bookings.
- Recurring-invoice and scheduling cron endpoints require the exact configured `CRON_SECRET` bearer value (at least 32 characters). They fail closed if unconfigured.
- The additive team schema, payment holds, management links and notification worker code exist locally, but their full lifecycle integration is not yet verified.

### Validation checkpoint

60 targeted tests pass across scheduling/OAuth/push/cron permissions, availability validation, exceptions, DST, intake, participant conflicts, invoice fees and paid-date behavior. TypeScript passes. Earlier real local PostgreSQL contention validation produced exactly one accepted reservation and one conflict. The complete payment, reminder and Google synchronization lifecycle has not passed end-to-end QA.

### Remaining release gates

1. Build staff/public team booking and customer-management screens and connect the existing individual booking surface to the shared lifecycle.
2. Finish incremental Google change processing, conflict handling, watch renewal and echo prevention. Existing unsigned watches must be replaced before rollout; old watches will correctly fail authorization.
3. Validate paid holds, late payments, duplicate webhooks, cancelled checkouts, invoice reconciliation and concurrent notification delivery against isolated database fixtures.
4. Configure `SCHEDULING_TOKEN_SECRET`, `CRON_SECRET` and a supported reminder schedule before rollout. Do not deploy the newly authenticated recurring cron without configuring its credential. Audit Google token encryption configuration.
5. Finish branding/embed integration, team reports, accessibility and desktop/mobile QA.
6. Review and apply only the three pending additive scheduling migrations to production, deploy, and perform live smoke checks. None has been applied to production at this checkpoint.

### Availability example for QA

For a collective page with Alex and Sam, Monday 10:00 should be offered only when both hosts are working and neither host has an overlapping reservation or connected Google event. A closed-date exception for Sam removes that time for the whole collective page. For a customer-selected-member page, choosing Alex checks Alex's hours and conflicts. These are server-engine expectations; the new public UI is still pending.


## Release checkpoint

Full public/staff pages, all four host modes, exceptions, intake, paid holds, lifecycle/reminders, Google incremental sync, widgets and reports are implemented. Targeted regressions, isolated database concurrency/payment/job flows and Chromium desktop/mobile checks pass. Seven additive migrations applied to production with invoice/line/booking digests unchanged (15 invoices, 6 bookings at migration time). Production signing and management secrets configured. Supabase minute scheduler installed INACTIVE pending successful deployment. Earlier scheduler queue permission attempts rolled back; final design uses short-lived HMACs and atomic replay protection, keeping the bearer secret out of the extension-owned queue. See [the usage guide](./team-scheduling.md). Final cloud build, alias promotion, smoke checks and scheduler activation remain required.

## Final rollout — complete

Deployment `dpl_3ZsycnfbHEemS6CkokVUiiq9tq3L` is Ready on www.clientwave.app. Cloud compilation, TypeScript and 159 page entries pass. Production homepage/DB health pass; private scheduling/reporting and both cron routes reject unauthenticated requests; unknown public/manage links return 404; widget delivery passes. The minute Supabase scheduler is active, has successful scheduled runs and returns authenticated HTTP 200. All three existing Google accounts completed incremental synchronization with zero reported errors.

Eight additive migrations (including the final legacy Booking/intake row-security migration) are applied. Original invoice/line/booking digests remain unchanged. Anonymous direct booking reads now return zero rows; authorized server access is preserved. New booking pages are configured by the business from Appointments; no customer bookings, charges or retrospective confirmations were created for smoke testing. Connecting Google now queues already-booked upcoming meetings without retrospective customer confirmations.

266 targeted automated checks passed across regression, calendar connection/sync, cron, outbound calendar operations and seven isolated local database flows. Chromium desktop/mobile checks and screenshot review pass. Provider write/charge paths are tested with mocks rather than real customer transactions or calendar edits.
