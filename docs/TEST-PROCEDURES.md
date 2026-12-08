# Test Procedures

Last Updated: 2026-04-30

Use this document for repeatable manual QA procedures, browser test flows, and screenshot capture recipes. Keep `docs/QA-CHECKLIST.md` for pass/fail tracking and use this file for the exact steps to run.

## How To Add Procedures
- Give each procedure a clear name and purpose.
- List prerequisites first so the run is reproducible.
- Write steps in the exact order they should be performed.
- Record expected results so failures are easy to spot.
- If the procedure produces a reusable asset, note the destination path and any cache-busting filename rule.

## Procedure Template
### Name
- Purpose:
- Preconditions:
- Steps:
- Expected Result:
- Artifacts:
- Notes:

## QA Account Conventions
- Use real-looking person names for manual QA and screenshot accounts.
- Use real-looking company names instead of placeholder/workspace-style names.
- Distinguish test accounts by email domain, not by obviously fake UI copy.
- Preferred QA email format: `FirstnameLastname@testuser.com`
- If a screenshot/demo account already exists with older naming, normalize the visible user and company names before capturing assets.
- Dedicated local E2E account: `jordanlee@testuser.com` (`Jordan Lee` / `Northwind Studio QA`), with credentials stored in `.env.local` as `E2E_EMAIL` and `E2E_PASSWORD`.

## Public Booking Screenshot Refresh
- Purpose: Recreate the homepage marketing screenshot for the public booking experience after booking-page or landing-page updates.
- Preconditions:
  - Local app is running and reachable on `http://127.0.0.1:3000`.
  - A valid public booking URL exists with active availability.
  - Playwright browser dependencies are installed in WSL.
- Steps:
  1. Register or use an existing QA user with configured availability.
  2. If configuring a new user, finish workspace setup, then configure availability in the dashboard scheduling settings.
  3. Open the public booking link for that user and confirm the scheduling page loads without dev overlay errors.
  4. Capture the screenshot from Playwright at desktop width, hiding the local Next dev badge during the shot.
  5. Save the image into `public/` with an incremented versioned filename such as `screenshot-booking-public-3.png`.
  6. Update the landing-page image reference to the new filename so browser/CDN cache does not hold the previous image.
  7. Open the saved image locally and verify that the page content is clean, readable, and free of debug UI.
- Expected Result:
  - The screenshot shows the public booking interface clearly.
  - No error badge, debugger UI, or floating global controls appear in the capture.
  - The homepage points at the latest versioned screenshot filename.
- Artifacts:
  - Marketing image in `public/`
  - Capture helper at `scripts/capture-booking-screenshot.mjs`
  - Updated landing-page reference in `src/app/page.tsx`
- Notes:
  - Current stable example URL used for local capture: `http://127.0.0.1:3000/book/alex-morgan`
  - Current capture command: `node scripts/capture-booking-screenshot.mjs`
  - Current local screenshot QA company: `Northwind Studio`
  - Keep incrementing the suffix (`-3`, `-4`, etc.) for future refreshes.

## Playwright Video Capture
- Purpose: Record reusable browser-run videos for smoke flows, debugging, or demo review.
- Preconditions:
  - Playwright browser dependencies are installed.
  - The app is reachable locally or `E2E_BASE_URL` points to the target environment.
- Steps:
  1. Run `pnpm test:e2e:video` to record videos for the full suite.
  2. Run `pnpm test:e2e:smoke:video` to record videos for the tagged smoke suite only.
  3. Run `pnpm test:e2e:demo:video` to record the dedicated demo flow (`login -> create draft invoice`).
  4. Open the generated `.webm` files under `test-results/` after the run finishes.
- Expected Result:
  - Each executed Playwright test saves a video artifact when video mode is `on`.
  - Default non-video test runs still keep the lighter `retain-on-failure` behavior.
- Artifacts:
  - `.webm` recordings in `test-results/`
- Notes:
  - Normal `pnpm test:e2e` and `pnpm test:e2e:smoke` runs still record video only on failure.
  - The dedicated demo spec lives at `e2e/demo-login-create-draft-invoice.spec.ts` and is tagged `@demo`.
  - Playwright loads `.env.local` directly, so the dedicated E2E account can be used without exporting shell vars first.
  - The video mode can also be overridden manually with `node scripts/run-playwright.mjs --video=on-first-retry` or `--video=off`.
