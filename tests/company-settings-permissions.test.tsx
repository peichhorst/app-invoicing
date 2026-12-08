import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, describe, expect, it, vi } from 'vitest';
import CompanySettings from '@/app/dashboard/(with-shell)/profile/CompanySettings';
vi.stubGlobal('React', React);
afterAll(() => { vi.unstubAllGlobals(); });
describe('company payment settings UI', () => {
  it.each(['OWNER', 'ADMIN', 'SUPERADMIN'])('renders manager payment controls awaiting browser hydration for %s', (role) => {
    const markup = renderToStaticMarkup(<CompanySettings role={role} initialName="Example business" />);
    expect(markup).toMatch(/<div id="stripe"[^>]*aria-disabled="true"/);
    const checkControl = markup.match(/<input\b[^>]*\/>\s*Accept checks by mail/);
    expect(checkControl).not.toBeNull();
    expect(checkControl?.[0]).toContain('disabled=""');
    expect(markup).not.toContain('Only workspace owners, admins, or superadmins');
  });
  it.each(['USER', 'unknown', null, undefined])('hides payment management for role %s', (role) => {
    const markup = renderToStaticMarkup(<CompanySettings role={role} initialName="Example business" />);
    expect(markup).not.toContain('Payment Details');
    expect(markup).not.toContain('Accept checks by mail');
    expect(markup).not.toContain('Venmo handle or phone number');
    expect(markup).not.toContain('Zelle handle or phone number');
    expect(markup).not.toContain('Only workspace owners, admins, or superadmins');
  });
});
