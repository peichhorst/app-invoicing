# Account Setup Guide

Setting up your ClientWave account is straightforward and can be completed in just a few minutes. This guide will walk you through each step to ensure your account is properly configured for maximum efficiency.

## Initial Registration

1. **Visit** [clientwave.app](https://clientwave.app) and click "Sign Up"
2. **Enter your email** and create a secure password
3. **Verify your email** by opening the emailed link and pressing **Confirm email**; links expire after 24 hours. Password signup does not grant workspace access until confirmation.
4. **Set up your workspace.** Answer **What name should clients see?** with your own name or your business name, then choose **Finish setup**. Booking pages and invoices show this name. You can change it later in **Settings → Business**. You can add your phone, address, logo, scheduling details and payment settings later.

## Company Profile Setup

### Basic Information
- **Company Name**: Enter your business name exactly as it should appear on documents
- **Legal Entity**: Specify if you're a sole proprietorship, LLC, corporation, etc.
- **Tax ID**: Add your EIN or SSN for tax purposes
- **Business Description**: Brief description of your services

### Company Name Source Of Truth
- **Workspace accounts**: `Company.name` is the canonical business name.
- **Personal accounts (no workspace yet)**: `User.companyName` is used as a fallback label.
- **Expected behavior**: Once a user is attached to a company, UI and outbound messages should prefer the company record.

**Usage Example**
```ts
const companyName = user.company?.name || user.companyName || 'ClientWave';
```

### Contact Information
- **Primary Phone**: The main number clients should use to reach you
- **Email**: Professional email address for client communication
- **Address**: Physical business address (this will appear on invoices)
- **Service Areas**: Define your primary service regions

### Branding Elements
- **Logo Upload**: Upload a high-resolution version of your logo (PNG, JPG, or SVG)
- **Browser Icon**: Company logos do not replace the application favicon; browser tabs and installed-app metadata always use the fixed ClientWave icon and blue brand color.
- **Colors**: Define your brand colors that will be used throughout the platform
- **Tagline**: Your company's slogan or value proposition
- **Header Wordmark**: ClientWave brand text is shown as connected single-line text (`ClientWave`) with slightly larger sizing for clearer mobile and PWA headers
- **Link Preview Metadata**: Social/text preview title, description, and image are configured in `src/app/layout.tsx` using Open Graph and Twitter metadata

## User Profile Configuration

### Personal Information
- **Full Name**: Your name as it should appear to clients
- **Title**: Your role (Owner, Project Manager, etc.)
- **Photo**: Professional headshot for client-facing communications
- **Bio**: Brief professional background information

### Permissions & Roles
- **Admin Rights**: Determine what administrative functions you have
- **Team Members**: Add and configure access for other team members
- **Notification Preferences**: Set up how and when you receive alerts

### Invite Onboarding Behavior
- Invited members and admins use the existing workspace’s invoice name. If their invitation supplied their name, they can enter the dashboard immediately. Otherwise, they enter only their personal name.

**Usage Example**
```ts
const displayName = user.companyName?.trim() || user.name?.trim() || '';
```

### Business Settings Access Rules
- The **Business** tab is available only to `OWNER`, `ADMIN`, or `SUPERADMIN`.
- Standard `USER` roles should manage personal profile fields in **Profile** and cannot save company-level business settings.
- A `401/403` while saving company phone/settings indicates role or session authorization, not a phone-format issue.

## Service Categories Setup

Define the types of services you offer:
1. **Service Groups**: Organize services into logical categories
2. **Standard Pricing**: Set baseline rates for common services
3. **Custom Fields**: Add specific details that apply to your industry

## Integration Connections

### Calendar Integration
- Connect your preferred calendar system (Google Calendar, Outlook)
- Set up automatic scheduling rules
- Configure availability settings

### Financial Integration
- Link your banking and payment accounts
- Configure payment processor details (Stripe and manual options)
- Configure tax settings and categories

### Communication Tools
- Set up SMS integration for direct client communication
- Configure email templates and signatures
- Establish notification preferences

## Verification and Compliance

- **License Information**: Upload copies of relevant licenses
- **Insurance Details**: Add insurance information for client confidence
- **Banking Information**: Verify bank accounts for payment processing
- **Tax Forms**: Complete necessary tax documentation

## Final Steps

1. **Review all information** for accuracy
2. **Test integrations** to ensure they're working properly
3. **Customize templates** with your branding and standard terms
4. **Set up your first client** to ensure everything is working

## Pro Upgrade Checkout

- The Pro upgrade flow is displayed as one continuous white section.
- Features and secure checkout are presented in the same container for visual consistency.
- The payment form is embedded into that section (no separate nested checkout card).

**Usage Example**
```tsx
<CheckoutForm
  amount={effectiveAmount}
  intentEndpoint="/api/payments/create-subscription-intent"
  saveCardContext="recurring"
  embedded
/>
```

## Sitewide User Access Management

`SUPERADMIN` users can manage account access from **Dashboard → Users**.

- **Plan** controls workspace billing access and supports `Free`, `Pro Trial`, and `Pro`.
- An active `Pro Trial` includes recurring invoices and recurring-payment setup; company members inherit this entitlement from the workspace owner.
- **Role** controls application permissions. Editable team-member roles are `User` and `Admin`.
- `Owner` identifies the workspace owner and remains fixed because company ownership and billing are attached to that user.
- `Superadmin` is the platform-wide role and cannot be assigned from the user table.
- Plans backed by an active Stripe subscription are read-only in the table and must be managed through billing.

Changing an owner from **Pro Trial** to **Pro** grants a manual Pro entitlement. Each workspace receives its own manual entitlement, so granting Pro to one owner does not affect another workspace. Manually granted plans are managed by a ClientWave administrator rather than through Stripe. Changing to **Pro Trial** starts a fresh 30-day trial.

## Support

If you encounter any issues during setup, contact our support team at [support@clientwave.app](mailto:support@clientwave.app) or use the in-app chat feature.

## Workspace Payment Management Roles

Workspace Owners, Admins, and Superadmins can manage company payment details, including Stripe, check mailing details, Venmo, and Zelle. The settings screen and company update API use the same management permission check. The Payment Details section is hidden for regular users and unknown/unset roles instead of displaying disabled controls or an access warning. Server-side company-update checks still reject unauthorized changes. A Superadmin manages the current workspace through this screen; supplying a different company ID does not change the save target.

Users keep one primary role. Multiple role types can share a permission, so a Superadmin does not also need an Owner or Admin role to edit payment details. Role labels, subscription plans, and company ownership remain separate concepts.


## Trial timing and expiration

Pro Trial lasts 30 days, followed by the existing seven-day grace period. Pro access ends at the exact end of grace. Workspace members inherit the owner’s current entitlement. A background maintenance job expires overdue trial records even when the owner has not logged in; Sitewide Users calculates access from the deadline and shows Trial, Trial grace or Trial expired with its date. A future trial deadline is not evidence that a registration is legitimate.

For older trial records without a deadline, the deadline is derived from the original registration date plus 30 days; visiting the app never restarts a trial. Stray whitespace in legacy plan labels is normalized when interpreting them. Paid subscription links and manual Pro grants are excluded from automatic trial expiry.

Expiration changes plan metadata only: clients, invoices, bookings and account roles are preserved. Existing Free limits still apply to creating clients and using Pro-only features. Historical trial dates are retained for admin review.


## Email confirmation and recovery

Password accounts must confirm their email before workspace access. Existing unconfirmed accounts are also required to verify, even if they have an old session. Enter the correct password at sign-in to reach the verification page, or open `/verify-email` to request another email. Check spam/junk folders. Expired or used links can be replaced from the same page. Successful verification opens the existing workspace without changing plans or extending trials.

Gmail and Google Workspace sign-in can confirm directly after server validation. A third-party email attached to a Google account requires an emailed challenge. Team invitation acceptance also confirms the invited account. Administrative magic links do not count as email verification. Google Calendar connection alone does not confirm a login email.

Password signup leaves the personal name and business name blank for onboarding. Google signup uses the name Google supplies and leaves the business name blank. Click **Confirm email** in a verification message to start onboarding. Owners of workspaces that already finished setup go straight to the dashboard. During required setup, the header shows the ClientWave logo and **Sign out**. Owners enter the name clients should see and select **Continue**. Invited members who need to enter a name can select **Finish setup** from their profile screen. Opening a bookmarked dashboard page or signing back in returns you to setup until you finish.

### Check payee

In **Settings → Business → Payment Details**, turn on **Accept checks by mail** to see the payee preview. The default uses the current business name. Select **Custom Name** to enter a different bank payee and save the settings.

For example, an owner entering **Avery Chen Studio** gets a booking page headed **Book with Avery Chen Studio** and invoices from **Avery Chen Studio**. If their bank accepts checks under **Avery Chen LLC**, the custom payee changes the check instructions while the booking page and invoice sender keep the studio name.

### Optional custom payment instructions
The owner setup starts with the client-facing name. Select **Continue** to open **Payment Details**, then check **Custom payment instructions** to add up to 1,000 characters for your invoices, such as ?Pay by bank transfer using the invoice number as the reference.? Choose **Finish setup** to save them or **Skip for now** to open your dashboard. Skipping preserves existing instructions. Manage instructions and set up Stripe, Venmo, Zelle, or checks in **Settings ? Business ? Payment Details**. Invited members complete only their own profile.
