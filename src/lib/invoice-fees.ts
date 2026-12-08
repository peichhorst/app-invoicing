import { z } from 'zod';

export type InvoiceFeeMode = 'business_absorbs' | 'client_pays';
export type InvoiceFeeChoice = InvoiceFeeMode | 'default';
export const invoiceFeeChoiceSchema = z.enum(['default', 'business_absorbs', 'client_pays']).nullish();

export function asInvoiceFeeMode(value: unknown): InvoiceFeeMode | null {
  return value === 'business_absorbs' || value === 'client_pays' ? value : null;
}

/** An absent edit value preserves the invoice; explicit default uses today's business setting. */
export function resolveInvoiceFeeChoice(choice: unknown, businessDefault: unknown, existing?: unknown): InvoiceFeeMode {
  const parsed = invoiceFeeChoiceSchema.parse(choice);
  if (parsed === 'business_absorbs' || parsed === 'client_pays') return parsed;
  if (parsed == null && asInvoiceFeeMode(existing)) return asInvoiceFeeMode(existing)!;
  return asInvoiceFeeMode(businessDefault) ?? 'business_absorbs';
}

/** Saved invoice settings take precedence over a recurring series and workspace defaults. */
export function resolveInvoiceFeeMode(invoice?: {
  stripeFeeResponsibility?: unknown;
  recurringParent?: { stripeFeeResponsibility?: unknown } | null;
} | null, company?: { stripeFeeResponsibility?: unknown } | null): InvoiceFeeMode {
  return asInvoiceFeeMode(invoice?.stripeFeeResponsibility)
    ?? asInvoiceFeeMode(invoice?.recurringParent?.stripeFeeResponsibility)
    ?? asInvoiceFeeMode(company?.stripeFeeResponsibility)
    ?? 'business_absorbs';
}
