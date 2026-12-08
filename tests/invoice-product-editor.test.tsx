import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, describe, expect, it, vi } from 'vitest';
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/components/invoicing/useClientOptions', () => ({ useClientOptions: () => ({ clients: [], loading: false, error: null }) }));
vi.mock('@/components/invoicing/useLeadOptions', () => ({ useLeadOptions: () => ({ leads: [], loading: false, error: null }) }));
vi.mock('@/components/ClientForm', () => ({ ClientForm: () => null }));
vi.mock('@/components/invoicing/DocumentPreview', () => ({ default: () => null }));
import { DocumentEditor, type DocumentEditorConfig } from '@/components/invoicing/DocumentEditor';
vi.stubGlobal('React', React);
afterAll(() => { vi.unstubAllGlobals(); });
const config = (type: DocumentEditorConfig['type']): DocumentEditorConfig => ({
  type, title: 'Invoice', backHref: '/dashboard/invoices', alwaysRecurring: type === 'recurring-invoice', onSubmit: async () => ({}),
});
describe('product selection in document editors', () => {
  it.each(['invoice', 'recurring-invoice'] as const)('hides product controls until compatible products are loaded in %s mode', (type) => {
    const markup = renderToStaticMarkup(<DocumentEditor config={config(type)} />);
    expect(markup).not.toContain('Add product');
    expect(markup).not.toContain('Choose a product');
    expect(markup).toContain('Add line item');
    expect(markup).not.toContain('name="items.0.description"');
    expect(markup).toContain('to get started.');
  });
  it('keeps client details first and hides invoice-type radios on dedicated recurring creation', () => {
    const markup = renderToStaticMarkup(<DocumentEditor config={config('recurring-invoice')} />);
    expect(markup).not.toContain('name="invoice-type"');
    expect(markup).toContain('Recurring invoice</p>');
    expect(markup.indexOf('Select a client')).toBeLessThan(markup.indexOf('Recurring invoice</p>'));
    expect(markup.indexOf('Select a client')).toBeLessThan(markup.indexOf('Line Items'));
    expect(markup.indexOf('Line Items')).toBeLessThan(markup.indexOf('Recurring invoice</p>'));
  });
  it('keeps invoice-type choices after client details on the general invoice form', () => {
    const markup = renderToStaticMarkup(<DocumentEditor config={{...config('invoice'),enableRecurring:true}} />);
    expect(markup).toContain('name="invoice-type"');
    expect(markup.indexOf('Select a client')).toBeLessThan(markup.indexOf('Invoice type'));
    expect(markup.indexOf('Invoice type')).toBeLessThan(markup.indexOf('Line Items'));
  });
  it('leaves the proposal editor without an invoice product picker', () => {
    const markup = renderToStaticMarkup(<DocumentEditor config={config('proposal')} />);
    expect(markup).not.toMatch(/for="product-/);
  });
  it('offers explicit future billing changes while editing a recurring invoice', () => {
    const markup = renderToStaticMarkup(<DocumentEditor config={{ ...config('recurring-invoice'), initialValues: { recurringEnabled: true } }} />);
    expect(markup).toContain('Apply these invoice settings to future recurring invoices');
  });
});
