# Sitewide Users

Only Superadmins can open **Sitewide Users**. Owners are directed to their workspace team page; other roles cannot open this sitewide management view.

## Filter and select

Use **Role** to show All roles, Owner, Admin, User, or Superadmin. The page shows the number of matching users. Changing the filter clears the current selection.

Selection checkboxes are in the leftmost desktop column and at the left of each mobile card. **Select all shown** selects matching users on the current page. Changing page or page size clears selection. The table header also has a select-all checkbox. Both show partial selection, and desktop/mobile share selection state. Use **Clear selection** to reset it.

**Delete selected** uses the existing user-deletion endpoints and confirmation. Selecting an Owner shows an additional warning: deleting an Owner removes their entire company and members, even if some of those members are outside the current filter. Deletion cannot be undone. Server-side permissions and deletion safeguards remain authoritative. Controls are disabled during the bulk request; partial failures are reported.

### Usage example

Filter to User, choose Select all shown, then review the selected count. Delete selected opens confirmation; Cancel leaves all records intact. Changing the filter to Admin first clears the User selection so hidden users are not accidentally included in a later action.

## Phone

The desktop **Name** cell groups the name, email and saved click-to-call phone number. Mobile cards show it below the email. Users without a saved number show a dash in the desktop table.

## Plan

The single **Plan** column combines the workspace plan selector, billing-source badge and relevant dates. Mobile cards show the same information.

| Label | Meaning |
| --- | --- |
| Subscribed | Saved Pro plan with a Stripe-managed subscription link |
| Manual | Pro access granted without Stripe; no automatic expiration |
| Trial | Pro Trial; not classified as a paid Pro subscription |
| Stripe linked | Stripe subscription link exists, but the saved plan is not Pro |
| No paid subscription | No saved paid subscription evidence |
| Ended | Stripe-backed Pro has a saved cancellation date that has passed |

Team members use their workspace owner?s plan; the table omits redundant inheritance labels. Scheduled cancellations show their date. This view does not fetch live Stripe collection status and does not claim to verify the latest payment. The existing Plan and Role controls remain available under their existing rules.


Trial labels use the workspace owner’s deadline rather than a stale stored tier. Active trials show their end date, grace periods show the grace deadline, and overdue trials show **Trial expired** with **Free** selected as the effective plan. Trials expire automatically without requiring the owner to sign in. Changing the Plan selector to Pro Trial explicitly starts a fresh 30-day trial; normal viewing, profile edits and role edits do not extend it.

### Manual Pro example

As a Superadmin, find the workspace Owner and choose **Pro (manual)** in Plan. This grants Pro to the workspace without creating a Stripe subscription, charging the user or retaining an old trial deadline. The badge reads **Manual** and **No expiration**. Access remains until a Superadmin changes the plan. Choose **Free** to remove the manual grant, or **Pro Trial** to start a fresh 30-day trial with the standard seven-day grace period. Stripe-managed plans are protected from this selector; change those through billing.

## Account confirmation

The **Account confirmation** column is immediately after **Name** (selection checkboxes remain leftmost). It shows **Confirmed** when the saved account confirmation flag is set and **Unconfirmed** otherwise, including for workspace Owners. The **Role** column separately identifies Owners, Admins, Users and Superadmins. This status is separate from plan, payment and suspected spam classification.


### Edit confirmation or role

Sign in directly as a Superadmin and open **Sitewide Users**. In the account’s row, use the **Account confirmation** dropdown to choose **Confirmed** or **Unconfirmed**. The change takes effect immediately. **Confirmed** grants access without asking the user to click a verification email. Superadmins receive a notice naming the administrator who made the change. **Unconfirmed** signs the user out and requires fresh verification. Changing status invalidates existing sessions and outstanding sign-in, verification, invitation and email-change links. Another Superadmin can edit your own confirmation status.

Use the **Role** dropdown in that row to switch a member between **User** and **Admin**. Owner and Superadmin roles are fixed here. The **Role** filter above the list only changes which rows you see.

### What confirms an account

- Password registration sends a 24-hour email verification link and does not create a workspace session. Signup shows **Check your email**. Clicking **Confirm email** in the message completes verification in the browser and opens onboarding. A workspace that already completed onboarding opens its dashboard. An expired or used link offers recovery.
- Google sign-in validates the token audience, issuer, expiry, subject and verified-email claim. Gmail and Google Workspace hosted-domain accounts confirm directly. Other Google-account email addresses receive a fresh mailbox challenge before access.
- Accepting a valid, unexpired team invitation confirms that invited account.
- Newly emailed magic-login links confirm mailbox ownership; admin-generated login links do not confer confirmation. Old login links without email-delivery provenance do not confirm an unconfirmed account.
- Completing the existing email-change verification flow confirms the new address. Administrative email changes reset confirmation; saving an unchanged address preserves it.

Unconfirmed accounts, including existing accounts with old sessions, cannot access authenticated workspace routes until verification. They can sign in with their password to reach `/verify-email`, request a new link there, or use the supported Google path. Confirmation does not change their role, workspace, billing plan or trial deadline. No account is classified as spam based only on this flag.

Verification and invitation links are consumed atomically; verification revokes old sessions. When first confirming a legacy unconfirmed account through Google or an emailed magic-login link, the old unverified password is replaced with a random value to prevent someone who preregistered another person's email from retaining access. A user who subsequently wants password login can use **Forgot your password?**.

When an account changes from unconfirmed to confirmed, ClientWave emails each Superadmin a private notification identifying the confirmed address. Repeat sign-ins and repeated verification attempts do not trigger additional notices.

### Usage example

An existing Owner signs in with the correct password but has no confirmation flag. The login offers **Send verification link** for their address. Clicking the link confirms their account and returns them to their existing workspace if setup is complete. Sitewide Users now shows **Confirmed** beside their name. Their plan and customer records are unchanged.

## Stripe setup access

Stripe account setup at `/api/users/onboard` requires a confirmed signed-in user. Requests must target that same user, including when the caller is a Superadmin; the endpoint does not support administrative onboarding on someone else?s behalf. Stripe creation uses the account?s saved email instead of a request-supplied address.

The page scrolls through the list. Lists with more than 25 records offer 25, 50 or 100 rows per page. Use **Columns** to include Company on desktop, and **More actions** for the magic link and delete controls.

On the directly subscribed account's row, **Subscribed** also shows the recurring rate from that account's linked Stripe subscription. The rate includes the subscription item quantities and billing interval, before discounts and taxes. An older agreed price is preserved. Inherited seats and manual grants have no subscription amount. Rates are cached for five minutes. When a fixed price cannot be read, the row says **Rate unavailable**.

## Log in as a user and switch back

In **Sitewide Users**, choose **Log in as** on the account you want to inspect. A Superadmin can open an unconfirmed account or another Superadmin account. The profile menu shows **Switch back** with the original sign-in email beneath it. Select it to return to that account’s dashboard. Switch back before starting another support session.

For example, if a new owner reports a setup problem before verifying their email, a Superadmin can open the owner's workspace to investigate. The owner stays **Unconfirmed**, their own sign-in still requires verification, and Stripe onboarding remains unavailable. Starting a support session does not send a confirmation email or a Superadmin confirmation notice.

Owners and Admins can use **Log in as** on confirmed Users and Admins in their own workspace. A generated **Magic Link** signs in directly and is available only for confirmed accounts. Use **Log in as** when you want the **Switch back** option.
