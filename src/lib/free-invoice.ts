import { z } from 'zod';
import { getInvoiceDisplayTotals } from './invoice-display';

const text = (max: number) => z.string().trim().max(max);
const date = z.string().refine(value => /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value, 'Enter a valid date');
export const freeInvoiceSchema = z.object({
  businessName: text(150).min(1, 'Enter your business name'),
  businessEmail: text(200).refine(v => !v || z.email().safeParse(v).success, 'Enter a valid business email'),
  businessAddress: text(500),
  clientName: text(150).min(1, 'Enter the client name'),
  clientEmail: text(200).refine(v => !v || z.email().safeParse(v).success, 'Enter a valid client email'),
  clientAddress: text(500),
  invoiceNumber: text(50).min(1, 'Enter an invoice number'),
  issueDate: date,
  dueDate: date.or(z.literal('')),
  notes: text(1000),
  paymentInstructions: text(1000),
  paymentOptions: z.object({
    venmoEnabled: z.boolean(), venmoHandle: text(100),
    zelleEnabled: z.boolean(), zelleHandle: text(200),
    checkEnabled: z.boolean(), checkPayee: text(150),
  }).optional(),
  items: z.array(z.object({
    description: text(300).min(1, 'Add a description for each line item'),
    quantity: z.number().int().min(1).max(100000),
    unitPrice: z.number().min(0).max(1000000).refine(v => Math.abs(v * 100 - Math.round(v * 100)) < 0.000001, 'Use at most two decimal places for the rate'),
    taxRate: z.number().min(0).max(100),
  })).min(1, 'Add at least one line item').max(50),
}).refine(v => !v.dueDate || v.dueDate >= v.issueDate, { message: 'Due date must be on or after the issue date', path: ['dueDate'] })
.superRefine((value, context) => {
  const methods = value.paymentOptions;
  if (!methods) return;
  for (const [enabled, detail, message] of [
    [methods.venmoEnabled, methods.venmoHandle, 'Enter your Venmo handle or uncheck Venmo'],
    [methods.zelleEnabled, methods.zelleHandle, 'Enter your Zelle email or phone number or uncheck Zelle'],
    [methods.checkEnabled, methods.checkPayee, 'Enter the check payee or uncheck Check'],
  ] as const) {
    if (enabled && !detail.trim()) context.addIssue({ code: 'custom', message });
  }
});

export type FreeInvoiceValues = z.infer<typeof freeInvoiceSchema>;

/** Map a local draft to the existing invoice preview and PDF models, without record IDs or payment links. */
export function buildFreeInvoice(values: FreeInvoiceValues) {
  const items = values.items.map(item => ({ ...item, name: item.description }));
  const totals = getInvoiceDisplayTotals({ items });
  return {
    invoice: { invoiceNumber: values.invoiceNumber, issueDate: values.issueDate + 'T12:00:00', dueDate: values.dueDate ? values.dueDate + 'T12:00:00' : null,
      status: 'OPEN', currency: 'USD', items, notes: values.notes, subTotal: totals.subtotal, taxAmount: totals.tax, total: totals.total },
    client: { name: values.clientName, companyName: values.clientName, email: values.clientEmail, address: values.clientAddress },
    user: { planTier: 'FREE', email: values.businessEmail, company: { name: values.businessName, email: values.businessEmail, addressLine1: values.businessAddress,
      venmoHandle: values.paymentOptions?.venmoEnabled ? values.paymentOptions.venmoHandle : '',
      zelleHandle: values.paymentOptions?.zelleEnabled ? values.paymentOptions.zelleHandle : '',
      mailToAddressEnabled: values.paymentOptions?.checkEnabled ?? false,
      mailToAddressTo: values.paymentOptions?.checkEnabled ? values.paymentOptions.checkPayee : '',
      customPaymentInstructions: values.paymentInstructions } },
    totals,
  };
}

/** Use a bounded filename independent of arbitrary user-provided path characters. */
export function freeInvoiceFilename(number: string) {
  return `invoice-${number.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 50) || 'download'}.pdf`;
}
