import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import CustomPaymentInstructions from '@/components/invoicing/CustomPaymentInstructions';
import DocumentPreview from '@/components/invoicing/DocumentPreview';
import CompanySettings from '@/app/dashboard/(with-shell)/profile/CompanySettings';
import { resolveInvoicePaymentMethods } from '@/lib/invoice-presentation';

beforeAll(() => { vi.stubGlobal('React', React); });
afterAll(() => { vi.unstubAllGlobals(); });
const noop = () => {};
const saved = 'Pay by bank transfer.\nUse the invoice number as reference.';

describe('optional custom payment instructions', () => {
  it.each([false, true])('shows a required, bounded textarea only when enabled=%s', enabled => {
    const html = renderToStaticMarkup(<CustomPaymentInstructions enabled={enabled} value={saved} onChange={noop} onEnabledChange={noop} />);
    expect(html.includes('<textarea')).toBe(enabled);
    if (enabled) { expect(html).toContain('maxLength="1000"'); expect(html).toContain('required=""'); expect(html).toContain(saved); }
  });
  it.each([false, true])('uses the same initial settings for onboarding=%s', onboardingMode => {
    const html = renderToStaticMarkup(<CompanySettings role="OWNER" initialName="Sample Studio" initialCustomPaymentInstructions={saved} onboardingMode={onboardingMode} />);
    expect(html).toContain('Custom payment instructions');
    expect(html).toContain(saved);
  });
  it('keeps new settings off and hides payment settings from regular members', () => {
    const owner = renderToStaticMarkup(<CompanySettings role="OWNER" initialName="Sample Studio" />);
    expect(owner).not.toContain('name="customPaymentInstructions"');
    const member = renderToStaticMarkup(<CompanySettings role="USER" initialName="Sample Studio" initialCustomPaymentInstructions={saved} />);
    expect(member).not.toContain('Custom payment instructions');
    expect(member).not.toContain(saved);
  });
  it('resolves only the current company instructions, trims and clears them', () => {
    expect(resolveInvoicePaymentMethods({ company: { customPaymentInstructions: '  '+saved+'  ' } }).customInstructions).toBe(saved);
    expect(resolveInvoicePaymentMethods({ company: { customPaymentInstructions: null } }).customInstructions).toBe('');
    expect(resolveInvoicePaymentMethods({ company: {} }).customInstructions).toBe('');
  });
  it('renders custom-only instructions safely without claiming no payment methods exist', () => {
    const methods = resolveInvoicePaymentMethods({ company: { customPaymentInstructions: '<script>test</script>' } });
    const html = renderToStaticMarkup(<DocumentPreview type="invoice" lineItems={[]} totals={{ subtotal: 0, total: 0 }} paymentMethods={methods} />);
    expect(html).toContain('&lt;script&gt;test&lt;/script&gt;');
    expect(html).not.toContain('No payment methods are set');
  });
});
