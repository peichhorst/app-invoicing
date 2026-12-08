# Team scheduling

Owners and admins can configure shared booking pages from **Appointments → Booking pages, team availability and reports**. Members can create and manage their own individual pages. Managers can configure hosts within their workspace. Superadmins retain platform management permissions; normal workspace lists remain scoped to the current workspace.

## Booking pages

Choose **New booking page**, name it and select its meeting type:

- **Individual:** one host receives every booking.
- **Customer chooses a member:** customers select a specific available team member.
- **Round robin:** each booking goes to an eligible host who was assigned least recently. Unavailable hosts are skipped; assignments and reservations are serialized so simultaneous requests cannot double-book a host.
- **Meet with all selected hosts:** requires at least two hosts and offers only times when every host is available. All selected hosts are reserved together.

Set duration, buffer, minimum notice, booking horizon, time zone, location/instructions and price. Each host’s own working hours, time zone and date exceptions determine availability. The booking-page time zone defines the displayed date; customers can display slot times in their own zone. Published pages have a shareable **Open booking page** link. Pause a page by clearing Published when editing it.

Existing appointments keep their booked hosts, duration and price when a page is edited. Saved buffers protect existing reservations even if future page settings change.

## Working hours and Google Calendar

Open **Hours & exceptions**, choose a host and save weekly hours in that host’s time zone. Add date exceptions for holidays or changed hours. An unavailable date blocks the entire day. Editing availability does not cancel existing appointments.

Each host connects their own Google account in Settings. Connecting or reconnecting queues their already-booked future meetings for calendar export without sending retrospective customer confirmations. Refresh tokens are reused only when the account identity is verified unchanged. Google Calendar busy times prevent new bookings. The dashboard shows connection status, last synchronization and errors, with **Sync now** for recovery. A calendar that cannot be verified is not assumed free: individual/collective bookings fail closed, selected-member bookings check that member, and round robin excludes failed calendars when another host can be verified.

Confirmed appointments synchronize to each connected host’s primary Google Calendar. Moving a mapped appointment in Google attempts to move the ClientWave booking while retaining its duration and checking every assigned host. Deleting its mapped event cancels the future appointment. Conflicting moves, all-day conversions and duration changes preserve the original booking, restore its calendar event and alert staff for review. Other Google events remain external busy periods; they do not become ClientWave appointments. Incremental cursors, durable pagination, account leases, authenticated pushes and periodic polling recover interrupted synchronization.

## Intake and reminders

Add up to ten intake questions: short answer, long answer, option selection or checkbox. Mark required answers as needed. Submitted answers are validated and saved with their labels so future question edits do not rewrite existing responses.

Choose reminders one day, one hour or fifteen minutes before the appointment. Confirmation, cancellation and reschedule messages are automatic. Messages include management and add-to-calendar links. Durable jobs retry temporary failures with provider idempotency protection. Rescheduling/cancellation invalidates obsolete reminders. Failed calendar/payment confirmation work is visible to staff and can be retried; email jobs with uncertain delivery require review before any manual resend.

## Free and paid appointments

Use $0 for a free appointment. A paid published page requires connected Stripe card payments. A customer’s chosen time is held for fifteen minutes while payment is collected through the existing invoice checkout. Payment details and disclosed processing fees are reviewed before paying. ACH is excluded from short appointment holds because settlement is asynchronous.

ClientWave creates one linked invoice per reservation, uses stable payment/idempotency keys and confirms the appointment from verified payment state. Browser success alone does not confirm an appointment. The management page polls for confirmation. Expired unpaid holds release their slots and void their unpaid invoices. Late payments or unavailable hosts result in **Payment review** so staff can arrange a new time or refund safely.

Cancellation does not automatically refund a paid invoice. Open **View invoice / refunds** to follow the business’s refund policy. Cancelling an unpaid hold voids its unpaid invoice. Paid rescheduling requires verified payment and keeps the booked amount. Payment-review bookings do not reserve a time until resolved.

## Manage appointments and reporting

Customers receive an expiring, private management link to view, cancel or reschedule a future appointment. Keep this link private. Rescheduling preserves assigned hosts, duration and price, checks current availability and refuses stale concurrent edits.

Staff use **Appointments & reports** to review recent appointments and intake answers, cancel/reschedule, record completed/no-show attendance after a meeting starts, review sync errors and open linked invoices. Team appointment history is retained for reporting; cancel modern team bookings rather than permanently deleting their history.

Reports offer thirty-day, ninety-day and one-year ranges. Appointment totals and collected revenue count collective bookings once; each participant receives their own activity and completed meeting-hours counts. Collected revenue uses the linked invoice’s reconciled amount paid, including refund adjustments. Regular members see only their own primary/participant reservations; managers see their workspace. A shortcut is also available on Reporting.

## Branded website widget

Open **Embed** beside a booking page and paste the script into an HTML block on the business website. It uses the workspace logo/color and loads the booking page in an iframe. Resize messages are accepted only from the expected origin and frame; customer details are not sent to the parent page. Secure payment opens separately while the appointment management page stays available for confirmation.

## Usage example

Create “Design consultation” as **Customer chooses a member**, select Alex and Sam, set thirty minutes and $25, add the required question “What would you like to discuss?”, and enable the one-hour reminder. Set each host’s weekly hours and connect their calendars. Share the booking-page link or copy its embed code. A customer chooses Sam, selects an available time and pays the linked invoice. Verified payment confirms the appointment, reserves Sam’s time, queues calendar/confirmation work and schedules the reminder. The customer can later use the private confirmation link to reschedule; staff can record completion and review Sam’s appointment totals.

## Operator configuration

`SCHEDULING_TOKEN_SECRET` signs private management links; changing it invalidates existing links. `CRON_SECRET` authenticates maintenance calls, including the existing recurring-invoice cron. Both must be configured before rollout. Google OAuth credentials, Google token encryption and Resend must be configured. Never log these values.

The scheduling maintenance endpoint is `/api/cron/scheduling`. It recovers calendar synchronization, expires unpaid holds, queues missed paid confirmations and processes due notifications. Production uses a minute scheduler with its signing credential stored in Supabase Vault; requests carry a short-lived HMAC and a one-use replay marker, so the extension-owned HTTP queue never contains the bearer secret; the Vercel Hobby plan’s daily cron remains for recurring invoices. This does not change the hosting plan. Monitor cron request outcomes and failed jobs; do not describe email delivery or Google changes as successful until their provider work is acknowledged.

## Appointment schedule on Home and Appointments

The schedule opens on **Upcoming**, with the soonest appointment first. An appointment stays there while it is in progress. After its scheduled end, it appears in **Past**, with the latest start time first. Switching tabs returns to the first page of that list.
