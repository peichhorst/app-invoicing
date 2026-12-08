import { chromium } from '@playwright/test';

const targetUrl = process.argv[2] || 'http://127.0.0.1:3000/book/alex-morgan';
const outputPath = process.argv[3] || 'public/screenshot-booking-public-4.png';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1165 } });

await page.goto(targetUrl, { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);

await page.addStyleTag({
  content: `
    nextjs-portal,
    [data-next-badge-root],
    [data-nextjs-toast] {
      display: none !important;
      visibility: hidden !important;
    }
  `,
});

await page.screenshot({ path: outputPath, fullPage: true });

const bodyText = await page.locator('body').innerText();
console.log(
  JSON.stringify(
    {
      targetUrl,
      outputPath,
      hasIssueBadgeText: /\bIssue\b/i.test(bodyText) || /hydration/i.test(bodyText),
    },
    null,
    2,
  ),
);

await browser.close();
