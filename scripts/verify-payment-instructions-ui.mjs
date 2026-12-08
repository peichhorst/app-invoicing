import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve('tsx/package.json'))('esbuild');
const { chromium } = require('@playwright/test');
const dir = 'tmp/pdfs/custom-instructions';
fs.mkdirSync(dir, { recursive: true });
const file = `${dir}/fixture.js`;
await build({ stdin: { contents: `import React from 'react';import {createRoot} from 'react-dom/client';import CompanySettings from './src/app/dashboard/(with-shell)/profile/CompanySettings';import {WorkspaceSetupForm} from './src/app/onboarding/WorkspaceSetupForm';const q=new URLSearchParams(location.search);createRoot(document.getElementById('root')).render(q.has('setup')?<WorkspaceSetupForm setup={q.has('member')?'member':'owner'} initialName="Sample Studio"/>:<CompanySettings role="OWNER" initialName="Sample Studio" onboardingMode={q.has('legacy')} initialCustomPaymentInstructions={q.has('saved')?'Saved transfer instructions':null}/>);`, resolveDir: process.cwd(), loader: 'tsx' }, bundle: true, outfile: file, jsx: 'automatic', define: { 'process.env': '{}' }, plugins: [{ name: 'test-only-adapters', setup(b) {
  b.onResolve({ filter: /^next\/(navigation|link)$/ }, a => ({ path: a.path, namespace: 'next-mock' }));
  b.onLoad({ filter: /.*/, namespace: 'next-mock' }, a => ({ loader: 'jsx', contents: a.path === 'next/link' ? 'export default function Link(p){return <a {...p}/>}' : 'export const useRouter=()=>({push(){},refresh(){}});' }));
  b.onResolve({ filter: /^\.\/actions$/ }, a => a.importer.endsWith('WorkspaceSetupForm.tsx') ? { path: 'setup', namespace: 'action-mock' } : undefined);
  b.onLoad({ filter: /.*/, namespace: 'action-mock' }, () => ({ contents: 'export async function completeWorkspaceSetup(previous,form){window.__setup=Object.fromEntries(form);return "";}' }));
} }] });
const server = http.createServer((req, res) => { if (req.url === '/bundle.js') { res.setHeader('Content-Type', 'application/javascript'); res.end(fs.readFileSync(file)); } else { res.setHeader('Content-Type', 'text/html'); res.end('<meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script src="/bundle.js"></script>'); } });
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  const base = `http://127.0.0.1:${server.address().port}`;
  const saved = [];
  await page.route('**/api/**', async route => { if (route.request().method() === 'PUT') saved.push(route.request().postDataJSON()); await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ company: { id: 'fixture', name: 'Sample Studio' } }) }); });
  for (const suffix of ['', '/?legacy=1']) {
    await page.goto(base + suffix);
    const checks = page.getByRole('checkbox', { name: 'Accept checks by mail', exact: true });
    await checks.waitFor();
    assert.equal(await checks.evaluate(el => !!el.closest('fieldset.bg-zinc-50')), false);
    assert.equal(await page.getByText('Payee name', { exact: true }).count(), 0);
    await checks.check(); await page.getByText('Payee name', { exact: true }).waitFor();
    await checks.uncheck(); assert.equal(await page.getByText('Payee name', { exact: true }).count(), 0);
    console.log('PASS conditional check panel, checkbox outside grey box:', suffix || 'settings');
  }
  await page.goto(base);
  const custom = page.getByRole('checkbox', { name: 'Custom payment instructions', exact: true });
  assert.equal(await custom.isChecked(), false);
  assert.equal(await page.getByLabel('Payment instructions', { exact: true }).count(), 0);
  await custom.check(); await page.getByLabel('Payment instructions', { exact: true }).fill('Pay by bank transfer.');
  await page.locator('button[type=submit]').click(); await page.waitForTimeout(100);
  assert.equal(saved.at(-1).customPaymentInstructions, 'Pay by bank transfer.');
  await custom.uncheck(); await page.locator('button[type=submit]').click(); await page.waitForTimeout(100);
  assert.equal(saved.at(-1).customPaymentInstructions, null);
  await page.goto(base + '/?saved=1');
  assert.equal(await page.getByRole('checkbox', { name: 'Custom payment instructions', exact: true }).isChecked(), true);
  assert.equal(await page.getByLabel('Payment instructions', { exact: true }).inputValue(), 'Saved transfer instructions');
  console.log('PASS settings custom instructions: hidden by default, enable/save, disable/clear and reload saved text');
  await page.goto(base + '/?setup=1');
  await page.getByRole('checkbox', { name: 'Custom payment instructions', exact: true }).check();
  await page.getByLabel('Payment instructions', { exact: true }).fill('Setup instructions');
  await page.getByRole('button', { name: 'Finish setup', exact: true }).click();
  await page.waitForFunction(() => window.__setup);
  assert.equal(await page.evaluate(() => window.__setup.customPaymentInstructions), 'Setup instructions');
  await page.goto(base + '/?setup=1&member=1');
  assert.equal(await page.getByRole('checkbox', { name: 'Custom payment instructions', exact: true }).count(), 0);
  console.log('PASS owner onboarding form data; member setup cannot change workspace instructions');
} finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
