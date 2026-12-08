import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { PaidInvoiceBadge } from '@/components/invoices/PaidInvoiceBadge';
vi.stubGlobal('React',React);afterAll(()=>{vi.unstubAllGlobals();});
describe('unified paid badges',()=>{
 it.each([['check','Check'],['venmo','Venmo'],['zelle','Zelle'],['cash','Cash'],['other','Wire transfer']])('shows %s with a green badge and method icon',(method,label)=>{
  const markup=renderToStaticMarkup(<PaidInvoiceBadge payments={[{provider:'manual',status:'succeeded',metadata:{manualPaymentMethod:method,manualPaymentMethodOther:'Wire transfer'}}]}/>);
  expect(markup).toContain(`Paid by ${label}`);expect(markup).toContain('bg-green-100');expect(markup).toContain(`data-payment-type="${method}"`);expect(markup).toContain('<svg');expect(markup).not.toContain('Marked');
 });
 it('puts Paid Online and the Stripe icon inside the same green badge',()=>{
  const markup=renderToStaticMarkup(<PaidInvoiceBadge payments={[{provider:'stripe',status:'succeeded'}]}/>);
  expect(markup).toContain('Paid Online');expect(markup).toContain('stripe-logo.svg');expect(markup).toContain('bg-green-100');expect(markup).toContain('data-payment-type="online"');
 });
 it('gives legacy paid invoices a generic confirmation icon',()=>{const markup=renderToStaticMarkup(<PaidInvoiceBadge payments={[]}/>);expect(markup).toContain('data-payment-type="paid"');expect(markup).toContain('<svg');});
});
