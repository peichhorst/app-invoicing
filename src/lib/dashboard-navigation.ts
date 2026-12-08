/** Treat recurring invoice creation routes as part of Recurring Payments, not Invoices. */
export function isDashboardNavActive(pathname: string | null, href: string, exact = false): boolean {
  if (!pathname) return false;
  if (href === '/dashboard/appointments' && pathname.startsWith('/dashboard/scheduling')) return true;
  const recurring = /^\/dashboard\/(?:invoices\/recurring-new|recurring(?:-new)?)(?:\/|$)/.test(pathname);
  if (href === '/dashboard/recurring') return recurring;
  if (href === '/dashboard/invoices' && recurring) return false;
  return exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}
