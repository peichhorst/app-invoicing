# Products

Owners, admins, and superadmins can create and edit catalog products. Open **Products**, use the pencil **Edit** action beside a product, or open its details and choose **Edit product**. Update its name, description, billing type, status, and price, then **Save changes**. Price is entered in dollars with a currency prefix: enter 24.95 for $24.95. It formats to two decimal places when leaving the field. The currency field is hidden for now; new products use USD, and editing an existing product preserves its saved currency. Subscription products also have an interval (Day, Week, Month, or Year) and interval count. The interval menu does not offer One-time; choose the One-time product type instead. Slug, tags, and features are hidden for now. Existing values are preserved; new product slugs are generated automatically.

Saving keeps the product ID and existing Stripe identifiers. Saving returns to the product details. Cancel returns without saving. Validation errors appear in the form so you can correct and retry.

Catalog edits apply to future selections. Existing invoices and recurring schedules retain their saved descriptions and agreed prices. To change a client's future recurring amount, edit an invoice in the series, review the lines, and check **Apply these invoice settings to future recurring invoices** before saving.

## Usage example

Open Hosting, choose Edit product, and change Price from 19.95 to 24.95. Save changes. New selections use $24.95. Existing $19.95 invoices and recurring schedules keep their agreed values until explicitly changed.

## Using products on invoices

Choose the invoice type first. One-time products are offered on one-time invoices; subscription products are offered on recurring invoices. Add product is hidden when there are no compatible active USD products. The first subscription product sets one shared interval for the invoice, and additional products must match it. Use quantity counters for multiple units. See [products on invoices](./invoices.md#products-on-invoices) for supported cadences and line items.

When a subscription product is selected on a recurring invoice, its schedule appears as a read-only billing summary instead of a second set of interval controls. Added line items repeat on that same schedule. Existing invoices retain their saved cadence after catalog edits.
