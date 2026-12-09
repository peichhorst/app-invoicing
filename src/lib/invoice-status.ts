import { InvoiceStatus } from '@prisma/client';

export type StatusPayment = { provider: string; status: string; metadata?: unknown };

export type PaidInvoiceType = 'online' | 'check' | 'venmo' | 'zelle' | 'cash' | 'other' | 'paid';

export const settledPaymentStatuses = ['succeeded', 'partially_refunded', 'refunded'] as const;

/** Callers supply payments ordered newest first, including any unsuccessful attempts. */
export function getLatestSettledPayment<T extends StatusPayment>(payments: T[]) {
  return payments.find(payment => settledPaymentStatuses.some(status => status === payment.status));
}

export function getPaidInvoicePresentation(payments: StatusPayment[] = []): { label: string; type: PaidInvoiceType } {
  const payment = getLatestSettledPayment(payments);
  if (payment?.provider === 'stripe') return { label: 'Paid Online', type: 'online' };
  if (payment?.provider !== 'manual') return { label: 'Paid', type: 'paid' };
  const metadata = payment.metadata && typeof payment.metadata === 'object' && !Array.isArray(payment.metadata) ? payment.metadata as Record<string, unknown> : {};
  const method = typeof metadata.manualPaymentMethod === 'string' ? metadata.manualPaymentMethod.trim().toLowerCase() : '';
  const labels: Record<string, string> = { check: 'Check', venmo: 'Venmo', zelle: 'Zelle', cash: 'Cash' };
  const custom = typeof metadata.manualPaymentMethodOther === 'string' ? metadata.manualPaymentMethodOther.trim() : '';
  const methodLabel = method === 'other' ? custom : labels[method];
  const type: PaidInvoiceType = method === 'other' ? 'other' : method in labels ? method as PaidInvoiceType : 'paid';
  return { label: methodLabel ? `Paid by ${methodLabel}` : 'Paid', type };
}

/** Show how a manual payment was recorded, while retaining online and legacy status labels. */
export function getInvoiceStatusLabel(status: InvoiceStatus, sentCount?: number | null, payments: StatusPayment[] = [], manuallySentAt?: Date | null): string {
  const normalizedSentCount = Number(sentCount ?? 0);

  switch (status) {
    case InvoiceStatus.DRAFT:
      return 'Draft';
    case InvoiceStatus.OPEN:
      if (normalizedSentCount <= 0) return 'Open';
      return normalizedSentCount > 1 ? `Sent (${normalizedSentCount})` : 'Sent';
    case InvoiceStatus.SENT:
    case InvoiceStatus.UNPAID:
    case InvoiceStatus.VIEWED:
    case InvoiceStatus.SIGNED:
    case InvoiceStatus.COMPLETED:
      if (manuallySentAt && normalizedSentCount <= 0) return 'Unpaid';
      return normalizedSentCount > 1 ? `Sent (${normalizedSentCount})` : 'Sent';
    case InvoiceStatus.PARTIALLY_PAID:
      return 'Partially Paid';
    case InvoiceStatus.OVERDUE:
      return 'Overdue';
    case InvoiceStatus.PAID:
      return getPaidInvoicePresentation(payments).label;
    case InvoiceStatus.PARTIALLY_REFUNDED:
      return 'Partially Refunded';
    case InvoiceStatus.REFUNDED:
      return 'Refunded';
    case InvoiceStatus.VOID:
      return 'Voided';
    default:
      return status;
  }
}

export function hasInvoiceBeenSent(sentCount?: number | null): boolean {
  return Number(sentCount ?? 0) > 0;
}
