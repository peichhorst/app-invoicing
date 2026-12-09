import { randomUUID } from 'node:crypto';
import { expect, test, type BrowserContext } from '@playwright/test';
import { Pool } from 'pg';

test.describe('Required workspace setup', () => {
  test.skip(process.env.RUN_ONBOARDING_E2E !== '1', 'Uses disposable local users and sessions.');
  test.describe.configure({ timeout: 180_000 });
  let pool: Pool;
  const userIds: string[] = [];
  const companyIds: string[] = [];

  test.beforeAll(() => {
    const db = new URL(process.env.DATABASE_URL!);
    if (!['localhost', '127.0.0.1'].includes(db.hostname) || db.port !== '5433') {
      throw new Error('This test requires the local QA database on port 5433.');
    }
    pool = new Pool({ connectionString: db.href });
  });

  async function signIn(context: BrowserContext, baseURL: string, role: 'OWNER' | 'ADMIN' | 'USER',
    name: string, completedCompany = false) {
    if (!['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname)) throw new Error('Local app required');
    const id = randomUUID(), companyId = randomUUID(), token = randomUUID();
    userIds.push(id);
    companyIds.push(companyId);
    await pool.query('INSERT INTO "User" (id,email,password,name,role,"isConfirmed","updatedAt") VALUES ($1,$2,$3,$4,$5,true,now())',
      [id, id + '@example.invalid', 'unused', name, role]);
    await pool.query('INSERT INTO "Company" (id,name,"ownerId","isOnboarded","updatedAt") VALUES ($1,$2,$3,$4,now())',
      [companyId, completedCompany ? 'Existing Workspace' : '', role === 'OWNER' ? id : null, completedCompany]);
    await pool.query('UPDATE "User" SET "companyId"=$1 WHERE id=$2', [companyId, id]);
    await pool.query('INSERT INTO "Session" (id,token,"userId","expiresAt") VALUES ($1,$2,$3,$4)',
      [randomUUID(), token, id, new Date(Date.now() + 600_000).toISOString()]);
    await context.addCookies([{ name: 'session_token', value: token, url: baseURL }]);
    return { id, companyId };
  }

  test.afterAll(async () => {
    if (!pool) return;
    try {
      await pool.query('DELETE FROM "Session" WHERE "userId" = ANY($1)', [userIds]);
      await pool.query('UPDATE "User" SET "companyId" = NULL WHERE id = ANY($1)', [userIds]);
      await pool.query('DELETE FROM "Company" WHERE id = ANY($1)', [companyIds]);
      await pool.query('DELETE FROM "User" WHERE id = ANY($1)', [userIds]);
    } finally {
      await pool.end();
    }
  });

  test('owner finishes with just a personal name from a bookmarked dashboard page', async ({ page, context, baseURL }) => {
    const { id, companyId } = await signIn(context, baseURL!, 'OWNER', '');
    await page.goto('/dashboard/invoices', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/onboarding$/, { timeout: 60_000 });
    await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
    await expect(page.locator('header a, aside nav')).toHaveCount(0);
    const personal = page.getByLabel('What name should clients see?');
    await expect(personal).toHaveValue('');
    await expect(page.getByRole('textbox', { name: 'Business name (optional)' })).toHaveCount(0);
    await expect(page.getByRole('checkbox', { name: 'Custom payment instructions' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Continue' })).toBeHidden();
    await personal.fill('Avery Chen');
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByRole('heading', { name: 'Payment Details' })).toBeVisible();
    const custom = page.getByRole('checkbox', { name: 'Custom payment instructions' });
    await expect(custom).not.toBeChecked();
    await custom.check();
    await page.getByRole('button', { name: 'Skip for now' }).click();
    await expect(page).toHaveURL(/\/dashboard$/, { timeout: 60_000 });
    expect((await pool.query('SELECT name,"isOnboarded" FROM "Company" WHERE id=$1', [companyId])).rows[0])
      .toEqual({ name: 'Avery Chen', isOnboarded: true });
    expect((await pool.query('SELECT name,"isOnboarded" FROM "User" WHERE id=$1', [id])).rows[0])
      .toEqual({ name: 'Avery Chen', isOnboarded: true });
    await page.goto('/dashboard/onboarding', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/dashboard$/, { timeout: 60_000 });
  });

  test('unnamed invited admin saves only their own name', async ({ page, context, baseURL }) => {
    const { companyId } = await signIn(context, baseURL!, 'ADMIN', '', true);
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('checkbox', { name: 'Use a separate business name' })).toHaveCount(0);
    await page.getByLabel('Your name').fill('Jordan Lee');
    await page.getByRole('button', { name: 'Finish setup' }).click();
    await expect(page).toHaveURL(/\/dashboard$/, { timeout: 60_000 });
    expect((await pool.query('SELECT name FROM "Company" WHERE id=$1', [companyId])).rows[0].name)
      .toBe('Existing Workspace');
  });

  for (const role of ['OWNER', 'USER'] as const) {
    test(role + ' with completed workspace or invited name skips setup', async ({ page, context, baseURL }) => {
      await signIn(context, baseURL!, role, role === 'OWNER' ? '' : 'Named Member', role === 'OWNER');
      await page.goto('/onboarding', { waitUntil: 'domcontentloaded' });
      await expect(page).toHaveURL(/\/dashboard$/, { timeout: 60_000 });
    });
  }

  test('owner can choose a separate workspace name', async ({ page, context, baseURL }) => {
    const { id, companyId } = await signIn(context, baseURL!, 'OWNER', 'Robin');
    await page.goto('/onboarding', { waitUntil: 'domcontentloaded' });
    await page.getByLabel('What name should clients see?').fill('Robin Studio');
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('checkbox', { name: 'Custom payment instructions' }).check();
    await page.getByLabel('Payment instructions', { exact: true }).fill('Pay by transfer using the invoice number.');
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(page.getByLabel('What name should clients see?')).toHaveValue('Robin Studio');
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByLabel('Payment instructions', { exact: true })).toHaveValue('Pay by transfer using the invoice number.');
    await page.getByRole('button', { name: 'Finish setup' }).click();
    await expect(page).toHaveURL(/\/dashboard$/, { timeout: 60_000 });
    expect((await pool.query('SELECT name FROM "User" WHERE id=$1', [id])).rows[0].name).toBe('Robin');
    expect((await pool.query('SELECT name FROM "Company" WHERE id=$1', [companyId])).rows[0].name).toBe('Robin Studio');
    expect((await pool.query('SELECT "customPaymentInstructions" FROM "Company" WHERE id=$1', [companyId])).rows[0].customPaymentInstructions)
      .toBe('Pay by transfer using the invoice number.');
    await page.goto('/book/' + id, { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Book with Robin Studio' })).toBeVisible();
    await expect(page.getByText('Meeting with Robin', { exact: true })).toBeVisible();
  });

  test('check settings preview and save the default and custom payees', async ({ page, context, baseURL }) => {
    const { companyId } = await signIn(context, baseURL!, 'OWNER', 'Robin', true);
    await page.goto('/dashboard/settings?tab=business', { waitUntil: 'domcontentloaded' });
    const checks = page.getByRole('checkbox', { name: 'Accept checks by mail' });
    await expect(page.locator('.company-settings-form').getByRole('button', { name: 'Save', exact: true })).toBeEnabled({ timeout: 30_000 });
    await checks.check();
    await expect(page.getByText('Make Checks Payable To:', { exact: true })).toBeVisible();
    await expect(page.locator('strong').getByText('Existing Workspace', { exact: true })).toBeVisible();
    await page.getByRole('radio', { name: 'Custom Name' }).check();
    await page.getByLabel('Custom check payee').fill('Robin Services LLC');
    await expect(page.locator('strong').getByText('Robin Services LLC', { exact: true })).toBeVisible();
    const save = async (expectedPayee: string | null) => {
      const form = page.locator('.company-settings-form');
      const invalid = await form.locator('input:invalid, select:invalid').evaluateAll(fields =>
        fields.map(field => field.getAttribute('name') || field.getAttribute('placeholder')));
      expect(invalid).toEqual([]);
      const button = form.getByRole('button', { name: 'Save', exact: true });
      await button.click({ timeout: 20_000 });
      await expect.poll(async () => {
        const result = await pool.query('SELECT "mailToAddressEnabled", "mailToAddressTo" FROM "Company" WHERE id=$1', [companyId]);
        return result.rows[0];
      }, { timeout: 30_000 }).toEqual({ mailToAddressEnabled: true, mailToAddressTo: expectedPayee });
    };
    await save('Robin Services LLC');
    await page.getByRole('radio', { name: 'Client-facing name' }).check();
    await save(null);
  });

  test('Google name is editable and the owner can sign out mid-setup', async ({ page, context, baseURL }) => {
    await signIn(context, baseURL!, 'OWNER', 'Google Name');
    await page.goto('/onboarding', { waitUntil: 'domcontentloaded' });
    await expect(page.getByLabel('What name should clients see?')).toHaveValue('Google Name');
    await page.getByLabel('What name should clients see?').fill('Preferred Name');
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(new URL('/', baseURL).href, { timeout: 60_000 });
    expect((await context.cookies()).some(cookie => cookie.name === 'session_token')).toBe(false);
  });
});
