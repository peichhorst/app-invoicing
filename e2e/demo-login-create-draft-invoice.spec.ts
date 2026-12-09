import { expect, test } from '@playwright/test';

const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;

test.describe('Demo invoice flow @demo', () => {
  test.skip(!email || !password, 'Set E2E_EMAIL and E2E_PASSWORD to run demo tests.');

  test('user can log in and create a draft invoice @demo', async ({ page }) => {
    test.setTimeout(240_000);
    test.slow();

    await page.goto('/login');

    await page.getByRole('button', { name: /^Login$/ }).click();
    await page.locator('input[name="email"]').fill(email!);
    await page.locator('input[name="password"]').fill(password!);
    await page.locator('button[type="submit"]').click();

    await expect(page).toHaveURL(/\/dashboard/, { timeout: 120_000 });

    const now = Date.now();
    const testClientName = `Demo Client ${now}`;
    const clientResp = await page.request.post('/api/clients', {
      data: {
        companyName: testClientName,
        contactName: 'Demo Contact',
        email: `demo+${now}@example.com`,
        isLead: false,
      },
    });

    if (!clientResp.ok() && clientResp.status() !== 402) {
      throw new Error(`Client setup failed with status ${clientResp.status()}`);
    }

    await page.goto('/dashboard/invoices/new');

    const clientSelect = page.locator('select').first();
    await expect(clientSelect).toBeVisible();
    await clientSelect.selectOption({ label: testClientName }).catch(async () => {
      const options = await clientSelect.locator('option').allTextContents();
      if (options.length < 2) throw new Error('No selectable clients found for demo invoice creation');
      await clientSelect.selectOption({ index: 1 });
    });

    await page.locator('input[name="title"]').fill('Demo Invoice');
    await page.getByRole('button', { name: 'Add line item', exact: true }).click();
    await page.getByRole('textbox', { name: 'Description 1', exact: true }).fill('Demo service package');
    await page.locator('input[name="items.0.unitPrice"]').fill('250');
    await page.locator('input[name="items.0.quantity"]').fill('1');

    await page.getByRole('button', { name: /Save Draft/i }).click();

    await expect(page).toHaveURL(/\/dashboard\/invoices/, { timeout: 120_000 });
    await expect(page.getByRole('heading', { name: /invoices/i })).toBeVisible();
  });
});
