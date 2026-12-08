import { describe,it,expect } from 'vitest';
import { isDashboardNavActive } from '@/lib/dashboard-navigation';
describe('recurring navigation ownership',()=>{
 it.each(['/dashboard/invoices/recurring-new','/dashboard/recurring-new','/dashboard/recurring','/dashboard/recurring/series'])('highlights only recurring payments on %s',path=>{expect(isDashboardNavActive(path,'/dashboard/recurring')).toBe(true);expect(isDashboardNavActive(path,'/dashboard/invoices')).toBe(false);});
 it.each(['/dashboard/invoices','/dashboard/invoices/new','/dashboard/invoices/id'])('retains invoice highlighting on %s',path=>{expect(isDashboardNavActive(path,'/dashboard/invoices')).toBe(true);expect(isDashboardNavActive(path,'/dashboard/recurring')).toBe(false);});
 it('does not match similar path prefixes',()=>{expect(isDashboardNavActive('/dashboard/invoices-other','/dashboard/invoices')).toBe(false);});
});
