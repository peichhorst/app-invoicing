# ClientWave Overview

ClientWave is a comprehensive business management platform designed specifically for service-based businesses. Our platform streamlines the entire customer lifecycle from lead acquisition to project completion and payment collection.

## Key Benefits

- **Unified Workflow**: Manage all aspects of your business from a single platform
- **Automated Processes**: Reduce manual work with intelligent automation
- **Professional Presentation**: Create polished proposals, contracts, and invoices
- **Client Communication**: Maintain clear communication channels throughout projects
- **Financial Management**: Track revenue, expenses, and profitability

## Core Components

### Opportunities
Track potential customers from initial contact through conversion. Use our smart qualification tools to focus on the most promising leads.

### Proposals
Create professional proposals quickly with customizable templates. Include detailed scopes of work, timelines, and pricing.

### Contracts
Generate and manage contracts with electronic signature capabilities. Ensure all parties are aligned before work begins.

### Invoices
Create and send professional invoices with flexible payment terms. Track payments and follow up on overdue accounts.

### Clients
Maintain comprehensive client profiles with project history, preferences, and communication records.

### Listings
Manage seller-owned inventory and public listings without mixing them into the billing `Products` catalog. Listings support inventory-backed classified/fixed-price presentation now, with auction expansion reserved for later.

## Getting Started

New users typically begin by:
1. Setting up their business profile and branding
2. Adding their personal profile details
3. Connecting key integrations such as Google or billing/email delivery preferences
4. Configuring scheduling availability and booking settings
5. Importing existing client information and beginning to track new opportunities

After email confirmation or verified Google sign-in, new owners choose the personal or business name clients will see on booking pages and invoices. Invited teammates enter a personal name only if their invitation did not include one. Integrations and scheduling are available from the dashboard after setup.

Our platform integrates seamlessly with popular tools like Google Calendar, making it easy to incorporate into existing workflows.

## Upgrade Experience

The Pro upgrade flow now uses a unified checkout section that combines:
- plan pricing and value summary
- expanded feature highlights
- secure Stripe checkout in the same card

This keeps upgrade context and payment actions in one place.

## Header Navigation

- When logged in, clicking the ClientWave or company logo opens `/dashboard`; when logged out, it opens the landing page.
- On mobile, the standalone header Dashboard button is hidden.
- The header profile/menu dropdown is available whether authenticated or not.
- Dashboard is accessed from the header dropdown menu (not a standalone header button).
- When logged out, the dropdown trigger uses a hamburger icon instead of the user avatar/chevron.
- The dropdown trigger uses a brand-color border and transparent background to match the mobile hamburger style.
- The logged-out dropdown hamburger now matches the primary mobile hamburger size and icon scale.
- The main mobile sidebar hamburger toggle is shown only when authenticated.
- On mobile when authenticated, the main sidebar hamburger appears on the opposite side of the user menu dropdown trigger.
- The dropdown keeps `Documentation`, `Chat`, and `Theme` actions visible.
- `Settings` is hidden from that dropdown.
- `Logout` appears for authenticated users.

## Landing Screenshots

- Landing page screenshots use an interactive magnifier-style zoom.
- Moving the cursor across a screenshot shifts zoom focus to the pointer position.
- The magnifier icon appears in the top-right when idle, hides during hover zoom, and clicking a screenshot opens a lightbox view.

## Chat UI

- The chat page no longer renders the debug panel.
- The floating chat launcher is anchored to the bottom-left side.


## Team scheduling

Appointments now include shared booking pages for individual hosts, customer-selected members, round robin and collective meetings, with personal hours/date exceptions, Google Calendar synchronization, intake, reminders, paid booking holds, branded embeds and team reports. Open **Appointments → Booking pages, team availability and reports**. See the [team scheduling guide](./team-scheduling.md) for setup and examples.

## Public landing page ? November 30, 2026

The landing page focuses on independent web designers, developers and small digital agencies. It explains the enquiry-to-proposal-to-contract-to-invoice workflow in six benefits and links to `/#workflow` and `/#pricing`. The product preview uses fictional workspace data and is labeled accordingly. It is not a testimonial.

Pricing shows Free and the current monthly Pro amount from the checkout configuration (Stripe price ID when configured, otherwise configured cents). The price is cached for five minutes. Unsupported, inactive or unavailable provider prices show an unavailable message rather than a guessed amount. Existing subscribers retain their own terms.

Usage example: Open the public homepage, choose **See pricing**, and review the monthly Pro amount and 30-day trial. Choose **Start your 30-day trial** to reach account registration. A signed-in user sees **Go to Dashboard** instead.

Payment copy distinguishes online Stripe processing from Venmo, Zelle and check payments that are received externally and recorded manually. Stripe processing fees remain separate from the subscription and ClientWave adds no platform commission to invoice payments. Digital signing is described without claiming ESIGN/UETA certification or a verified legal audit trail.

The hero places the configured monthly Pro price beside the primary trial action: **30 days free. Then [configured price]/month. Cancel anytime.** On narrow screens it wraps below the button. **Why ClientWave?** follows below the hero on all screen sizes, with lead-to-payment workflow, own Stripe account and scheduling benefits. Full pricing cards remain at `/#pricing`.
