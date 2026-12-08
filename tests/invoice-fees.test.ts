import { describe, it, expect } from 'vitest';
import { resolveInvoiceFeeChoice, resolveInvoiceFeeMode } from '@/lib/invoice-fees';
describe('invoice fee policy', () => {
 it.each(['business_absorbs','client_pays'])('uses workspace default %s for new invoices', value=>{expect(resolveInvoiceFeeChoice(undefined,value)).toBe(value);});
 it('preserves an existing override on unrelated edits',()=>{expect(resolveInvoiceFeeChoice(undefined,'client_pays','business_absorbs')).toBe('business_absorbs');});
 it('explicit default adopts the current workspace setting',()=>{expect(resolveInvoiceFeeChoice('default','client_pays','business_absorbs')).toBe('client_pays');});
 it('allows either override against the opposite default',()=>{expect(resolveInvoiceFeeChoice('client_pays','business_absorbs')).toBe('client_pays');expect(resolveInvoiceFeeChoice('business_absorbs','client_pays')).toBe('business_absorbs');});
 it('rejects invalid fee settings',()=>{expect(()=>resolveInvoiceFeeChoice('invalid','client_pays')).toThrow();});
 it('prioritizes saved invoice over series and workspace',()=>{expect(resolveInvoiceFeeMode({stripeFeeResponsibility:'business_absorbs',recurringParent:{stripeFeeResponsibility:'client_pays'}},{stripeFeeResponsibility:'client_pays'})).toBe('business_absorbs');});
 it('uses series for legacy invoices, then workspace',()=>{expect(resolveInvoiceFeeMode({recurringParent:{stripeFeeResponsibility:'client_pays'}},{stripeFeeResponsibility:'business_absorbs'})).toBe('client_pays');expect(resolveInvoiceFeeMode({}, {stripeFeeResponsibility:'client_pays'})).toBe('client_pays');expect(resolveInvoiceFeeMode()).toBe('business_absorbs');});
});
