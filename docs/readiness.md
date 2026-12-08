# Release readiness report

Open **Readiness** in the dashboard. Owners, Admins and Superadmins can view the report. Start with the first open check. Each card gives the environment, the latest recorded evidence, the next action and the result required to pass. Failed checks come first, followed by reported issues and checks that still need verification.

A local pass covers the test cases listed on the card. For example, the payment tests exercise simulated Stripe events. The separate Stripe test-mode check covers paying an invoice, issuing refunds and inspecting the resulting invoice in the app. The report keeps the two results independent.

**Export CSV**, **Export JSON** and **Print / PDF** include the checks, their evidence and the next actions. Dates refer to when someone ran a check or reported an issue. The report is a snapshot shipped with the application.

## Refreshing the evidence

Run the named local test suites from the project root.

```sh
pnpm readiness:check
```

The command writes the result of each suite to `src/lib/readiness-test-results.json`. It returns a nonzero exit code for failed or incomplete checks. If the runner stops before producing a results file, the previous dated snapshot stays in place. Include the refreshed file with the next release.

For a manual check, update its record in `src/lib/readiness.ts` with the environment, observed result, date and evidence source. Mark a check passed only after observing its stated success condition. Use a designated test workspace and mailbox for delivery checks and Stripe test mode for financial transactions.
