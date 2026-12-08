import { Invoice, InvoiceStatus, PaymentStatus, Prisma } from '@prisma/client';
import prisma from '@/lib/prisma';
import { isPastDueDateByDay } from '@/lib/date-status';

type PaymentDb = Pick<Prisma.TransactionClient, 'invoice' | 'payment'>;

const SUCCESSFUL_PAYMENT_STATUSES = [
  PaymentStatus.succeeded,
  PaymentStatus.partially_refunded,
  PaymentStatus.refunded,
];

export type InvoicePaidAmounts = {
  paidAmount: Prisma.Decimal;
  refundedAmount: Prisma.Decimal;
};

export async function computeInvoicePaidAmounts(
  invoiceId: string,
  db: PaymentDb = prisma
): Promise<InvoicePaidAmounts> {
  const aggregate = await db.payment.aggregate({
    where: {
      invoiceId,
      status: { in: SUCCESSFUL_PAYMENT_STATUSES },
    },
    _sum: {
      amount: true,
      refundedAmount: true,
    },
  });

  const paidAmount = new Prisma.Decimal(aggregate._sum.amount ?? 0);
  const refundedAmount = new Prisma.Decimal(aggregate._sum.refundedAmount ?? 0);
  const netPaid = paidAmount.minus(refundedAmount);

  return {
    paidAmount: netPaid,
    refundedAmount,
  };
}

export async function reconcileInvoiceStatus(invoiceId: string, db: PaymentDb = prisma, paidAtOverride?: Date): Promise<Invoice | null> {
  const invoice = await db.invoice.findUnique({
    where: { id: invoiceId },
  });

  if (!invoice) {
    return null;
  }

  const { paidAmount } = await computeInvoicePaidAmounts(invoiceId, db);

  const total = new Prisma.Decimal(invoice.total ?? 0);
  const zero = new Prisma.Decimal(0);
  const now = new Date();

  let nextStatus: InvoiceStatus;

  if (paidAmount.greaterThanOrEqualTo(total)) {
    nextStatus = InvoiceStatus.PAID;
  } else if (paidAmount.greaterThan(zero)) {
    nextStatus = InvoiceStatus.PARTIALLY_PAID;
  } else if (isPastDueDateByDay(invoice.dueDate, now)) {
    nextStatus = InvoiceStatus.OVERDUE;
  } else {
    nextStatus = InvoiceStatus.OPEN;
  }

  const currentAmountPaid = new Prisma.Decimal(invoice.amountPaid ?? 0);
  const needsAmountUpdate = !paidAmount.equals(currentAmountPaid);

  const updates: Prisma.InvoiceUpdateInput = {};

  if (needsAmountUpdate) {
    updates.amountPaid = paidAmount.toNumber();
  }

  if (invoice.status !== nextStatus) {
    updates.status = nextStatus;
  }

  if (nextStatus === InvoiceStatus.PAID && (paidAtOverride || !invoice.paidAt)) {
    updates.paidAt = paidAtOverride ?? now;
  }

  const updated = Object.keys(updates).length === 0 ? invoice : await db.invoice.update({ where: { id: invoiceId }, data: updates });
  const appointmentDb = db as Prisma.TransactionClient;
  if (nextStatus === InvoiceStatus.PAID && invoice.status !== InvoiceStatus.PAID && typeof appointmentDb.booking?.findUnique === 'function' && typeof appointmentDb.bookingNotification?.upsert === 'function') { const {queuePaidAppointmentConfirmation}=await import('@/services/appointment-payments'); await queuePaidAppointmentConfirmation(appointmentDb, invoiceId); }
  return updated;
}
