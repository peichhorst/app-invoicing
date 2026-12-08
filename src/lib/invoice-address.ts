export type InvoiceAddress = {
  street: string;
  suite: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
};

/** Format optional structured address fields consistently for the live preview and PDF. */
export function formatInvoiceAddress(value: InvoiceAddress): string {
  const parts = Object.fromEntries(Object.entries(value).map(([key, text]) => [key, text.trim()]));
  if (![parts.street, parts.suite, parts.city, parts.state, parts.postalCode].some(Boolean)) return '';
  return [parts.street, parts.suite, [parts.city, [parts.state, parts.postalCode].filter(Boolean).join(' ')].filter(Boolean).join(', '), parts.country].filter(Boolean).join('\n');
}
