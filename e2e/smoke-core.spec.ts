import { expect, test } from '@playwright/test';

const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;

test('public landing page renders @smoke', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText(/ClientWave/i).first()).toBeVisible();
});

test('authenticated user can reach dashboard + invoices @smoke', async ({ page }) => {
  test.skip(!email || !password, 'Set E2E_EMAIL and E2E_PASSWORD to run authenticated smoke tests.');

  await page.goto('/login');
  await page.getByRole('button', { name: /^Login$/ }).click();
  await page.locator('input[name="email"]').fill(email!);
  await page.locator('input[name="password"]').fill(password!);
  await page.locator('button[type="submit"]').click();

  await expect(page).toHaveURL(/\/dashboard/);

  await page.goto('/dashboard/invoices');
  await expect(page.getByRole('heading', { name: /invoices/i })).toBeVisible();
});
