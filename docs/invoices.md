# Invoices Management

The Invoices module allows you to create, send, and track professional invoices efficiently. Streamline your billing process and accelerate payment collection with automated features and professional presentation.

The workspace invoice list and CSV show workspace invoices for Owners and Admins and personal invoices for other users, including platform Superadmins using the regular dashboard. Select an invoice number to open its details. **Edit** and **Send** or **Resend** are available on the row. Open **More actions** for the PDF, the public invoice, and any payment actions that apply. **Delete invoice** is at the bottom and asks for confirmation. Voided invoices show **Restore** as their main action.

## Invoice Creation

Recurring invoices and automatic recurring-payment setup are available to paid Pro workspaces and active Pro Trial workspaces, including team members who inherit the workspace owner's plan. Free workspaces can continue editing existing invoices but cannot create or newly enable recurring schedules.

### New Invoice Process
1. Navigate to **Invoices > New Invoice**
2. Select the client from your contact database
3. Choose the associated opportunity or project
4. Add line items with descriptions, quantities, and rates
5. Apply taxes or discounts as appropriate
6. Preview and send the invoice

### Quick Invoice Creation
- Use templates for recurring billing
- Duplicate previous invoices for similar projects
- Create invoices directly from opportunities
- Generate bulk invoices for multiple clients

## Invoice Components

### Header Information
- Invoice title, shown consistently in live preview, public view, dashboard detail, and generated PDF
- Invoice number (automatically generated or custom). Automatic `INV-` numbers advance from the highest existing numeric `INV-` number on the account, even if earlier invoices were deleted. Invoices generated from proposals and contracts use the same sequence. A custom number must be unique on the account.
- Write line-item descriptions in a multiline field. Text wraps while you type, and line breaks carry through to the preview and PDF.
- On the invoice detail page, descriptions wrap within their column while quantity, pricing, and tax stay on single lines in the wide table. Narrow layouts show each item as a labeled card.
- On the invoice list or detail page, choose **Send** or **Resend** to open the delivery dialog. **Send email now** uses the saved client email. **Mark as sent manually** records that you shared it outside ClientWave and shows a **Sent manually** badge beside the invoice status. It leaves the payment status and email count unchanged. **Delete invoice** asks for confirmation and returns you to the invoice list after deletion.
- Invoice date and due date
- Client contact information
- Your company details and logo

### Line Items
- **Description**: Clear explanation of goods/services provided
- **Name**: Defaults to the description for internal records and integrations
- **Quantity**: Amount of goods or time spent
- **Rate**: Price per unit or hourly rate
- **Amount**: Calculated total for each line item
- **Tax**: Applicable tax calculations

### Totals Section
- Subtotal calculation
- Tax amount breakdown
- Discount application
- Grand total
- Payment terms

On the invoice list, expand **More actions** to find the red trash button immediately beside the email button.

When both payment links are available, the invoice email stacks **Pay Invoice Online** and **Access Client Portal** on narrow screens.

## Invoice Templates

### Template Creation
1. Go to **Settings > Invoice Templates**
2. Choose from available template designs
3. Customize colors, fonts, and layout
4. Add your company logo and branding
5. Modify sections to match your business needs
6. Save and set as default

### Template Customization
- **Layout Options**: Single column, two column, or detailed layouts
- **Branding Elements**: Colors, fonts, logos, and headers
- **Content Sections**: Additional fields for special terms or information
- **Conditional Logic**: Different layouts based on invoice type or client

## Payment Processing

### Payment Methods
- **Credit Card**: Stripe integration for online payments
- **ACH Transfer**: Bank-to-bank transfers
- **Check**: Traditional paper check payments
- **Cash**: Cash payment recording

### Payment Terms
- **Net 30**: Standard 30-day payment terms
- **Due on Receipt**: Immediate payment required
- **Custom Terms**: User-defined payment schedules
- **Deposit Requirements**: Upfront payment for large projects
- **Refund policy (Stripe pass-through)**: Refunds apply to service amount only; processing fees are non-refundable.

### Online Payment Portal
- Secure client payment portal
- Invoice checkout now uses Stripe **Payment Element** (instead of card-only Card Element).
- If ACH (`us_bank_account`) is enabled and eligible on the connected Stripe account, ACH appears in checkout alongside card.
- When both Card and ACH are enabled, checkout shows explicit Card/ACH tabs (Card selected by default).
- If **Client pays Stripe fees** is enabled, switching tabs recalculates totals using the selected method fee schedule.
- If **Business absorbs Stripe fees** is enabled, the main Stripe form keeps all enabled methods available.
- Invoice list/detail, client portal, public invoice view, PDF, and checkout now recompute the base invoice amount from current line items when they exist, so stale cached invoice-header totals do not misstate or overcharge the invoice before any Stripe processing fee is added.
- The database now enforces invoice-header total sync from `InvoiceItem` rows, and `pnpm audit:invoice-totals` can audit or repair any legacy header/item mismatch.
- Invoice checkout uses the saved invoice fee choice. **Business Settings -> Default Stripe Processing Fees** supplies the starting value for new invoices; each invoice can override it. Client-supplied `applyStripeFee` flags cannot override a saved invoice.
  When enabled, checkout computes:
  - `Invoice amount` (base)
  - `Processing fee` (derived from configured Stripe fee rate/fixed cents)
  - `Total` (base + fee)
- In invoice email content and PDF, when **Client pays Stripe fees** is enabled, the Pay Online section now shows a short processing-fee notice under the button (Credit Card rate and ACH rule/cap).
- Automatic receipt generation
- Payment confirmation notifications
- Transaction history tracking

### Invoices Page Layout
- The primary **New Invoice** button is shown in the top invoices header area.
- Filter controls are positioned directly below the invoice summary section for clearer scanning flow.
- For an invoice sent through ClientWave, the delivery dialog also offers **Send as Reminder**.

### Invoice PDF Payment Methods
- The invoice PDF only shows **Pay online** when Stripe is configured (both `stripeAccountId` and `stripePublishableKey` are present).
- The invoice PDF shows **Zelle** only when a Zelle handle is saved.
- The invoice PDF shows **Venmo** only when a Venmo handle is saved, and includes a Venmo QR code.
- For paid invoice PDFs, the header now shows only **Paid on** and omits the separate issue-date row.
- Invoice email payment options also show a Venmo QR code when a Venmo handle is configured.
- Payment settings are resolved from Company Settings first, then user-level profile fields as fallback.
- In the PDF payment section, **Venmo / Zelle / Check** are shown first (Venmo first, Check last), and the **Pay Invoice** online button appears last on its own line.
- Invoice emails and PDFs now include a branded **View Public Portal** button (matching the pay CTA style) so clients can jump directly into their portal from either format.
- If no payment methods are configured, the PDF shows a fallback note asking the client to call or email to arrange payment.

### Invoice Live Preview Payment Methods
- The invoice editor live preview now shows the same payment-method section while creating/editing invoices.
- Entered invoice notes render in the preview Notes section; the `No notes added.` fallback appears only when the Notes field is empty.
- When online payment is enabled, **Pay Invoice Online** sits above the other payment methods. Configured **Venmo**, **Zelle**, and **Check** methods have separate cards that wrap to fit the available space in the preview and public invoice. The PDF puts them side by side and gives the check address more room. Invoice email stacks the cards.
- Pay-link presentation is now button-style in both preview and emailed/attached PDF (instead of rendering long raw URLs), with a short helper note when the link is generated only after send.
- In invoice and recurring-invoice editors, **Save Without Sending** now finalizes the invoice as **Open** and payable/reportable without emailing the client yet. Sending later increments `sentCount` and switches the UI label to **Sent**.
- For unpaid invoice PDFs, payment methods are rendered on a dedicated second page, and page one shows a short note: "View next page for payment methods."
- Stripe webhook handling now includes secret-resolution fallback (platform and stored account secrets) and can create a fallback payment row from `invoiceId` metadata on `payment_intent.succeeded` when a pre-created payment row is missing.
- It uses Company Settings payment values first, with user-level profile values as fallback.
- Issue date and due date in live preview are parsed as local calendar dates to avoid timezone day-shift.
- New invoices start with a due date one calendar month after the default issue date, including when opened with a client already selected. Select **Remove due date** to clear it from the form and preview. **Set due date** adds a date one calendar month after the current issue date.
- The preview header shows the company logo (when a logo URL is configured).
- In invoice mode, the live preview header shows an invoice number line only when a real invoice number exists.
- Preview and email PDF now share a common invoice presentation mapping utility for payment method resolution (company-first fallback, pay-link visibility, Venmo/Zelle/Check ordering, and no-method fallback message).
- The emailed invoice PDF layout/branding now mirrors the live preview structure more closely (header placement, Bill To card, table styling, totals emphasis, payment cards, and footer branding).
- The emailed invoice PDF now uses your workspace primary brand color for key accents (company name, invoice heading, total highlight, and pay link) instead of a fixed default blue.
- Invoice phone numbers now use a shared display format across preview and email/PDF contexts (US numbers shown as `(###) ###-####`, with graceful fallback for other formats).
- On Free plan workspaces, preview shows **Powered by ClientWave** directly below "Thank you for your business!"
- In the invoice creator layout, the **Save Without Sending** and **Send Invoice** buttons are positioned below the preview section.
- When check payments are enabled, **Make Checks Payable To:** appears on its own line above the payee name and any mailing address lines in the invoice preview, PDF, public invoice, and invoice email.
- In invoice mode, the live preview now shows a small **Preview** badge above the main preview container, and the check-payment card label reads **Check**.
- For recurring invoices, the live preview now shows recurring payment terms (for example monthly terms), and the same recurring terms are included in emailed/downloaded PDFs.

### Usage Example (Invoice PDF)
1. Leave Stripe, Venmo, and Zelle blank in company settings.
2. Send an unpaid invoice and open its PDF.
3. The **Payment Methods** section will display: "No payment methods are set on this invoice. Please call or email to arrange payment."
4. Add a Venmo handle and resend.
5. The PDF now shows the Venmo handle plus a QR code for scan-to-pay.
6. Add a Zelle handle.
7. The PDF now includes both Venmo and Zelle entries.
8. Connect Stripe (set `stripeAccountId` and `stripePublishableKey`).
9. The PDF now includes the **Pay online** payment link.

### Usage Example: Stripe Fee Pass-Through (API/Checkout Foundation)
1. Set **Business Settings -> Default Stripe Processing Fees -> Client pays Stripe fees**.
2. Open an invoice payment link.
3. Checkout will automatically include processing fee lines.
4. The server computes a gross amount that covers Stripe processing fees and returns:
   - `baseAmountCents`
   - `stripeFeeCents`
   - `amountCents` (final charge)
5. Checkout displays the fee breakdown and charges the final amount.

## Invoice Tracking

### Status Monitoring
- **Draft**: Internal/incomplete invoice state only. Draft invoices are not part of the normal saved-and-payable billing flow.
- **Open**: Invoice has been finalized and is payable/reportable, but may not have been emailed yet.
- **Sent**: Invoice has been sent and is awaiting payment
- **Partial Payment**: Some payment received
- **Paid**: Full payment received. In the invoice list (desktop/mobile) and invoice detail, manually recorded payments display **Paid by Check**, **Paid by Venmo**, or **Paid by Zelle** using the saved payment method. Cash and custom methods are also shown. Older payments without a saved method display **Paid**. Online payments display **Paid Online** in the same green badge.
- **Overdue**: Payment past due date
  Overdue starts the day after the due date (not on the due date itself).
- Legacy note: backend invoice records still use internal states like `DRAFT`, `OPEN`, and `UNPAID`, but invoice UI now distinguishes internal **Draft** from finalized **Open** and emailed **Sent** invoices.
- Client-facing portal/public invoice routes now hide internal `DRAFT` invoices entirely; only payable/finalized invoice states are exposed there.
- **Paid dates.** The invoice list and detail page show the recorded paid date below the paid status. **Change date** is available when the latest settled payment was recorded manually. **Paid Online** and older invoices without a payment record show the date as read-only.
- After the paid date is edited, generated/public invoice PDFs and payment-status displays now prefer the invoice `paidAt` value, and the stored official invoice PDF is regenerated so downloaded permanent copies stay in sync.
- **Invoice List Status Column**: The list/detail surfaces now distinguish **Draft**, **Open**, **Sent**, **Paid**, **Overdue**, and refund states. When an invoice has been sent more than once, the sent badge includes the count.

### Permanent Invoice Deletion
- The trash button permanently deletes an invoice in any status, including open, paid, refunded, and voided invoices. Deletion no longer changes invoices to `VOID`.
- Confirm **Permanently delete** to remove the invoice, line items, and associated payment records from the app. This removes that history from reports and cannot be undone. External payment transactions are not refunded by deletion.
- The delete action is also available on invoices in the **Voided invoices** filter.
- When the last invoice in a recurring series is deleted, its recurring schedule is deleted so that series stops generating invoices. Deleting one invoice in a series with remaining invoices leaves the schedule in place.
- **Delete all invoices** in the Invoices header removes all invoices and recurring schedules in your billing scope, including paid and voided records. Invoice-status and team-member list filters do not limit this action. Clients are retained.
- Owners and admins can clear their company's invoices. Team members can clear only their own invoices; the bulk action never grants platform-wide deletion to a superadmin.
- Deleting a client permanently deletes all of that client's invoices and recurring schedules as part of the same transaction.
- Voided invoices are hidden from client-facing portal and public short-link invoice surfaces.
- Draft invoices are also hidden from client-facing portal and public short-link invoice/PDF surfaces.
- In the client portal, invoice navigation/pay actions now depend on whether invoices exist, not on whether a public short-code is present. `Pay online` remains available for payable invoices even if view/PDF short links are unavailable.
- Invoice creation now assigns a public short-code immediately, and older non-void invoices are backfilled on invoice surfaces so dashboard `Public Invoice` actions plus client-portal `View details` / `Download PDF` links stay available consistently.

### Payment Tracking
- Record all payment methods
- Track partial payments
- Monitor outstanding balances
- Identify late-paying clients

## Automation Features

### Recurring Invoices
- Set up automatic monthly billing
- Configure seasonal billing schedules
- Adjust amounts based on usage or time
- Cancel or modify recurring invoices
- In the standard **New Invoice** form, checking recurring now maps directly to recurring schedule payload fields (`recurring`, interval/day, next occurrence), so a recurring parent schedule is actually created (not a one-time invoice only).
- In `/dashboard/invoices/recurring-new`, saving now uses the same invoice payload flow as standard invoices (including recurring schedule fields), and form validation failures show a visible error toast.
- Forced-recurring forms now keep recurring interval/payment terms controls visible even after validation errors.
- Validation errors in the editor now surface the first concrete field message in the toast, so hidden/implicit failures are easier to diagnose.
- New recurring schedules start in `PENDING` and only transition to `ACTIVE` after the first invoice in that series is marked paid.
- Recurring list "Subscription" badges are now payment-aware: they display `PENDING` until first paid invoice is detected (via `firstPaidAt` or paid child invoice), while `PAUSED` and `CANCELLED` remain authoritative.
- Recurring invoices now have a dedicated **Processing Fee Mode** in the recurring settings block:
  - **Business Absorbs Fees** (default/recommended) keeps recurring charges fixed for clients.
  - **Client Pays Fees** adds Stripe processing fees to recurring invoice checkout totals.
- Fee behavior for recurring invoices is now resolved per recurring series (not only company-global Stripe fee settings). This keeps subscription-style pricing predictable by default.

### Reminders
- **First Reminder**: Sent at due date
- **Second Reminder**: Sent 7 days after due date
- **Final Notice**: Sent 14 days after due date
- **Custom Schedules**: User-defined reminder timing

### Notifications
- Email alerts when invoices are viewed
- Payment received notifications
- Overdue invoice warnings
- Custom notification rules

## Reporting and Analytics

### Revenue Reports
- Monthly, quarterly, annual revenue
- Outstanding receivables
- Client payment history
- Profit margin analysis

### Performance Metrics
- Days to payment
- Invoice aging report
- Client payment patterns
- Payment method preferences

## Client Communication

### Invoice Delivery
- **Email**: Direct email delivery with payment links
- **Portal**: Access through client portal
- **Print**: Physical mail option
- **SMS**: Text message notifications

### Payment Reminders
- Automated reminder campaigns
- Personalized follow-up messages
- Escalation procedures for overdue accounts
- Collection agency referrals

## Integration Capabilities

### Accounting Software
- **QuickBooks**: Direct sync for financial records
- **Xero**: Cloud-based accounting integration
- **Excel**: Export options for spreadsheet users
- **Custom APIs**: Third-party software connections

### Project Management
- Link to associated opportunities
- Time tracking integration
- Expense tracking connection
- Milestone-based billing

## Best Practices

- **Send Promptly**: Invoice immediately after work completion
- **Be Clear**: Use detailed line item descriptions
- **Follow Up**: Implement systematic follow-up procedures
- **Offer Convenience**: Multiple payment options
- **Track Everything**: Monitor payment patterns and trends

## Troubleshooting

### Common Issues
- **Delivery Problems**: Ensure email addresses are correct
- **Payment Processing**: Verify payment processor configurations
- **Invoice total mismatch protection**: If a legacy invoice ever has a cached header total that does not match its line items, checkout and invoice displays now derive from the line items first. You can audit existing rows with `pnpm audit:invoice-totals` and repair them with `pnpm audit:invoice-totals --fix` after the migration is deployed.
- **Tax Calculations**: Check tax settings and regulations
- **Integration Errors**: Confirm connection settings
- **Broken "Official PDF" Link in Email**: If storage is not fully configured and a placeholder URL is present, the email suppresses the "Official PDF" link to avoid sending a broken URL.

## Support

For invoice-related questions, visit our [FAQ](./faq.md) or contact support at [support@clientwave.app](mailto:support@clientwave.app).

## Products on invoices

Client details stay at the top of the editor. On the general Create Invoice form, choose **Invoice type** (**One-time** or **Recurring**) below the client details. The dedicated Create Recurring Invoice page shows a fixed **Recurring invoice** label and its schedule controls, without invoice-type radio buttons. Recurring billing requires Pro or an active Pro Trial.

Use **Add line item** for a manually entered description, quantity, price, and optional tax. **Add product** appears only after compatible active USD products have loaded. If the catalog is empty or has no compatible products, only custom entry is offered. A catalog error offers Retry and leaves custom entry available.

- One-time invoices offer only one-time products.
- Recurring invoices offer only subscription products. The first selected product sets the billing interval; additional products must match it. One invoice has one shared schedule. Applying a changed interval or billing day to an existing series updates its schedule and calculates the next billing date from today. Price-only edits leave the series schedule intact.
- The supported schedules are daily, weekly, monthly, quarterly, and yearly. Products billed every three months map to quarterly and every twelve months to yearly. Other interval counts are not offered for invoice selection yet, so their cadence cannot be silently shortened.

Choose **Add product**, select a product, and its saved name/description and price fill the line. Product prices are converted from catalog cents to invoice dollars. Use the **? / +** quantity controls or type a whole-number quantity. Adding the same product again increases its quantity. Product description and price use the saved configuration; **Convert to line item** keeps the current values and makes them editable. Tax remains configurable on the line.

Use **Remove product** to remove a selected product. Changing invoice type requires removing product lines or converting them to line items first, so an existing charge is not silently changed to a different billing type. Existing saved product links and agreed prices remain intact when editing without changing billing mode or cadence, including legacy links created before compatibility filtering.

Creating recurring invoices and collecting automatic payments are separate: the schedule creates invoices; automatic charges require a client-authorized saved payment method. Choosing a subscription product does not itself authorize payment collection. A product does not need Stripe product or price IDs to appear on an invoice.

New recurring schedules retain the original lines, product links, quantities, prices, and tax rates for future invoices. Catalog edits do not change saved invoice prices or recurring charges. If a catalog product is deleted, existing invoice text and prices remain, and recurring billing continues using the agreed values.

To connect a product to an existing recurring invoice:

1. Open **Invoices**, select **Recurring invoices**, and choose **Edit** on the invoice.
2. Choose **Add product** and select a compatible subscription product. Review its quantity and tax. Convert an old product line to a custom item or remove it if replacing it.
3. To use these lines on future invoices in the series, check **Apply these invoice settings to future recurring invoices**.
4. Save the invoice. Without that checkbox, the change applies only to the invoice being edited.

Existing amount-only recurring schedules keep their current behavior until you explicitly apply edited line items to future invoices. An older recurring invoice without a linked schedule will get a pending schedule when this option is saved; existing schedules keep their current status.

### Usage example

For monthly hosting at $19.95, choose Recurring, use Add product to select Hosting, and set quantity to 1. The product sets the monthly billing interval. Future invoices use $19.95 even if the catalog price later becomes $24.95. To change that client's future billing, edit an invoice in the series, select/review the new price, check the option to apply the lines to future invoices, and save. Previously issued invoices are not rewritten.

Only compatible active USD products appear because the invoice editor currently bills in USD. If products cannot load, retry or continue with custom lines. Previously linked unavailable products remain visible as saved product lines, with their existing description and price.

### Usage example: clear invoices

Open **Invoices**, select **Delete all invoices**, review the company/account scope in the confirmation, then choose **Permanently delete all**. All invoice statuses in that scope are removed, even if the list is currently filtered to paid invoices. The clients stay in Clients. To remove a client and their billing records together, use that client's trash button instead.

## Stripe fee defaults and invoice overrides

In Settings, **Default Stripe Processing Fees** controls the initial fee choice for new invoices and new recurring schedules. Every invoice editor has **Stripe Processing Fees**, with **Use business default**, **Business absorbs Stripe fees**, and **Client pays Stripe fees**. Saving freezes the selected fee mode on that invoice. Changing the workspace default later does not rewrite existing invoices or recurring schedules.

For recurring invoices, a change applies only to the invoice being edited unless **Apply these invoice settings to future recurring invoices** is checked. That option applies the edited lines, prices, tax, and fee mode to the series. Checkout, previews, PDFs, and email notices use the saved invoice setting.

Usage example: Keep the business default at Business absorbs, then choose Client pays on one invoice. That invoice includes the configured Stripe fee at checkout; other invoices retain their own saved fee choices.

## Paid badges and payment dates

The invoice list uses one green badge for each paid invoice: **Paid Online**, **Paid by Check**, **Paid by Venmo**, **Paid by Zelle**, **Paid by Cash**, or the custom payment method. Each has a payment icon. Historical paid records without a known method show **Paid**.

When using **Mark paid**, choose the payment method and **Paid date** before confirming. The date defaults to today and can be changed to the actual received date. For a manual payment, use **Change date** below the paid status in the invoice list or on the invoice detail page. Save updates the invoice and the associated latest manual payment together. This keeps manual payment reporting aligned. Online payment dates are read-only.

Usage example: A check received November 20 but entered November 24 can be marked paid with Paid date November 20. If entered incorrectly, open Change date, select the correct date, and Save.

## Invoice Summary layout

The invoice list has four summary columns: **Total Invoices**, **Paid**, **Unpaid**, and **Expected Total**. Paid and Unpaid emphasize their dollar amounts, with invoice counts underneath. Expected Total has its own highlighted column and equals Paid + Unpaid; it is not a separate forecast or an additional charge. Summary figures retain the existing reporting scope and automatic refresh behavior.

The columns stack on small screens and use two columns at intermediate widths. Loading placeholders preserve the layout, and a failed summary request offers Retry.

Paid and Unpaid also show their percentage of Expected Total, calculated from dollar amounts rather than invoice counts and rounded to at most one decimal place. Empty totals show 0%. The summary header includes **View Reporting**, linking to the Reporting dashboard.

The summary also shows **Total Revenue Since [date]**, using the same all-time company paid-invoice total and earliest paid-date basis as Home. It refreshes every ten seconds and is separate from the four summary metrics and their percentages. No paid invoices shows $0.00 with an empty-state explanation. If there is no company context, this company-wide revenue section is omitted.


### Adding invoice items

New one-time and recurring invoices start with an empty item list. Click **+ Add line item** to enter a description, quantity and price, or **+ Add product** to choose a compatible saved product. Add product appears only when compatible products exist. Manually entered rows are labeled **Line item**. Existing invoices retain their saved rows when edited. You can remove the last row, but must add at least one item before saving.

Example: Open New Invoice, choose the client, then click **+ Add line item** for consulting work or **+ Add product** for a saved one-time service.


### Subscription-controlled schedules

On New Recurring Payment, choose the client, add products or line items, then review Billing directly below Line Items. The first subscription product sets the billing interval. The editor displays a read-only ?Bills monthly ? Set by Monthly Hosting? summary with the saved billing day instead of duplicate interval/day controls. Every added line item repeats on that same schedule. Additional products must match; use a separate recurring invoice for another interval. Removing or converting all product rows restores the schedule controls and keeps the current schedule until you change it. Existing saved invoices retain their agreed interval when a catalog product is later edited.

Dashboard refund notifications use recorded payment refunds visible to the signed-in user. Opening a new workspace or deleting a paid invoice does not trigger a refund notice.

Public paid receipts and emailed paid receipts omit the Payment Methods section. Their PDF downloads and email attachments use the paid receipt layout. Unpaid invoices continue to show the available payment instructions.

## Free public invoice generator

Open `/free-invoice-generator` without signing in. This free tool uses the same invoice preview, totals calculation and PDF template as the workspace. Enter your business and client names, optional contact details and addresses, invoice number and dates, then add line items (whole-number quantities, USD rates and optional per-line tax). Add notes or payment instructions and choose **Download PDF**. The live preview updates as you edit.

Usage example: Add `Website design`, quantity `2`, rate `125` and tax `8.25%`. The preview and PDF show subtotal `$250.00`, tax `$20.63` and total `$270.63`. Download the PDF and send it to the client yourself.

No account or email signup is required. Invoice values remain in the browser tab; the tool does not save clients/invoices, send email, create payment links or transfer the draft to a new account. Refreshing clears the form. Downloads use a sanitized invoice-number filename and include Powered by ClientWave. Up to 50 line items, 1,000-character notes/payment instructions and valid issue/due dates are supported. Amounts are in USD; optional company logos and currency selection are not included in this first version.

The homepage links to the generator. **Try ClientWave** leads to login/registration for saved clients, email delivery, Stripe payments and recurring work. Workspace authentication and normal invoice APIs remain unchanged.

The public generator shows fictional personal/business-name and address examples as placeholder text for the sender and client. These fields start empty; example text is never used as an invoice value.

The public generator supplies name/id/autocomplete metadata for browser autofill, with separate sender and client groups. Sender name uses organization, recipient name uses name, and addresses use street-address. Saved browser suggestions depend on the visitor?s browser/profile. No private workspace data is loaded into the public tool.

On the public generator, **Download PDF**, validation feedback and download status appear directly below **Live preview**, before the signup card. The button submits the invoice form and retains required-field validation.

The public generator introduction reads ?Create your invoice, check the live preview and download a PDF.? The template-comparison and browser-storage explanatory paragraph were removed from the introduction; behavior remains unchanged.

The signup CTA below Download PDF promotes sending invoices with online payment links, accepting payments through the user?s own Stripe account and tracking payment status. The payment-instructions helper no longer includes the ClientWave payment-link disclaimer.

The free generator uses separate street/suite/city/state/postal/country inputs with browser autofill and searchable country/state suggestions from the Settings country/state catalog. Both formatted addresses update the preview and PDF. The extra Live preview heading is removed; a dark Invoice Preview badge identifies the preview above the download action.

## Optional payment methods and custom instructions

In the free invoice generator, choose any combination of **Venmo**, **Zelle**, **Check**, and **Custom payment instructions**. All are optional. A selected Venmo/Zelle/check method requires its handle or check payee. Only selected methods appear in the live preview and downloaded PDF. Public PDFs use the shared payment layout without requesting external QR images. These are instructions for payments arranged outside the free tool, not connected payment processing.

**Custom payment instructions** starts unchecked. Checking it reveals the text area; enter up to 1,000 characters. Unchecking hides the text area and omits its text from the preview/PDF, even if the draft still contains text. Rechecking within the same form restores the draft text.

Workspace owners can set this on the optional **Payment Details** step during onboarding. Managers can also open **Settings ? Business ? Payment Details**. Enable **Custom payment instructions**, enter text and save. Saving it unchecked clears the workspace setting. Member-only onboarding does not expose or accept workspace payment changes. The setting is used by invoice previews, unpaid public invoice pages, new invoice emails and newly generated PDFs; paid receipts omit payment instructions. Previously stored PDFs are not rewritten automatically.

Usage example: Check **Custom payment instructions**, enter `Pay by bank transfer. Use the invoice number as reference.`, then save/download. To remove that option, uncheck it and save/download again. No other payment method is required.

In onboarding/Business Settings, **Accept checks by mail** sits outside its grey details panel. The payee and mailing preview panel appears only after the checkbox is selected.

Operator note: `20261130000000_add_custom_payment_instructions` adds one nullable Company text field. Apply it before deploying this feature. The migration has been applied and verified on the guarded localhost:5433 QA database only; production has not been migrated.

Release update (2026-11-30): The free generator is now a single column: form, invoice preview, Download PDF, then signup CTA. The custom-instructions migration has been applied and verified in production using schema metadata only; no customer/financial records were read or changed. Application rollout is in progress.

Release sign-off (2026-11-30): The single-column generator and optional payment settings are live at https://www.clientwave.app/free-invoice-generator. Desktop/mobile layout, anonymous PDF generation and database health verified.
