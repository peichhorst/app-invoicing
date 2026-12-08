import { nextRecurringOccurrence } from '@/lib/recurring-schedule';
import { Prisma, RecurringInvoice, Prisma as PrismaTypes } from '@prisma/client';
import { InvoiceStatus, Invoice } from '@/lib/prisma-types';
import prisma from '@/lib/prisma';
import { createInvoice } from './InvoiceService';
import { sendInvoiceEmail } from '@/lib/email';
import { snapshotRecurringItems, resolveRecurringItems, type RecurringItemSnapshot } from '@/lib/invoice-products';
import { validateInvoiceProducts } from '@/lib/invoice-products-server';
import { snapshotInvoiceFeeMode } from '@/lib/invoice-fees-server';

interface CreateRecurringInvoiceInput {
  clientId: string;
  userId: string;
  title: string;
  amount: PrismaTypes.Decimal;
  currency?: string;
  interval: string; // 'day', 'week', 'month', 'year'
  dayOfMonth?: number | null;
  dayOfWeek?: number | null;
  stripeFeeResponsibility?: 'business_absorbs' | 'client_pays';
  nextSendDate: Date;
  sendFirstNow?: boolean;
  items: Array<{
    productId?: string | null;
    name: string;
    description?: string;
    quantity: number;
    unitPrice: PrismaTypes.Decimal;
    taxRate?: PrismaTypes.Decimal | null;
  }>;
}

/**
 * Create a recurring invoice with associated schedule
 */
export async function createRecurringInvoice(input: CreateRecurringInvoiceInput): Promise<{ recurringInvoice: RecurringInvoice; firstInvoice?: Invoice }> {
  const items = snapshotRecurringItems(input.items);
  await validateInvoiceProducts(items);
  const stripeFeeResponsibility = await snapshotInvoiceFeeMode(input.userId, input.stripeFeeResponsibility);
  // Create the recurring invoice schedule
  const recurringInvoice = await prisma.recurringInvoice.create({
    data: {
      clientId: input.clientId,
      userId: input.userId,
      title: input.title,
      amount: input.amount,
      items,
      currency: input.currency || 'USD',
      interval: input.interval,
      dayOfMonth: input.dayOfMonth || null,
      dayOfWeek: input.dayOfWeek || null,
      stripeFeeResponsibility,
      nextSendDate: input.nextSendDate,
      status: 'PENDING',
      sendFirstNow: input.sendFirstNow ?? true,
    },
  });

  let firstInvoice: Invoice | undefined;

  // Optionally create the first invoice immediately
  if (input.sendFirstNow !== false) {
    const invoiceItems = input.items.map((item) => ({
      productId: item.productId || null,
      name: item.name,
      description: item.description,
      quantity: item.quantity,
      unitPrice: Number(item.unitPrice),
      taxRate: item.taxRate == null ? null : Number(item.taxRate),
    }));

    // Generate a unique invoice number
    const invoiceCount = await prisma.invoice.count({
      where: { userId: input.userId }
    });
    
    const newInvoice = await createInvoice({
      userId: input.userId,
      clientId: input.clientId,
      title: `${input.title} - Initial Invoice`,
      issueDate: new Date(),
      dueDate: null, // Could be configurable
      notes: `Initial invoice for recurring series: ${input.title}`,
      status: InvoiceStatus.OPEN,
      items: invoiceItems,
      stripeFeeResponsibility,
      recurring: true,
      recurringInterval: input.interval,
      recurringDayOfMonth: input.dayOfMonth || null,
      recurringDayOfWeek: input.dayOfWeek || null,
      nextOccurrence: getNextOccurrence(new Date(), input.interval, input.dayOfMonth, input.dayOfWeek),
      invoiceNumber: `SUB-${String(invoiceCount + 1).padStart(4, '0')}`,
      sendEmail: true, // Send immediately for the first invoice
    });

    firstInvoice = newInvoice;

    // Link the first invoice to the recurring parent
    await prisma.invoice.update({
      where: { id: firstInvoice.id },
      data: { recurringParentId: recurringInvoice.id },
    });
  }

  return { recurringInvoice, firstInvoice };
}

/**
 * Create a recurring invoice schedule only (without creating the first invoice)
 * Used when creating recurring invoices from the API route after the initial invoice is already created
 */
export async function createRecurringInvoiceSchedule(data: {
  clientId: string;
  userId: string;
  title: string;
  amount: PrismaTypes.Decimal;
  currency: string;
  interval: string;
  dayOfMonth: number | null;
  dayOfWeek: number | null;
  stripeFeeResponsibility?: 'business_absorbs' | 'client_pays';
  nextSendDate: Date;
  items?: RecurringItemSnapshot[];
}): Promise<RecurringInvoice> {
  const stripeFeeResponsibility = await snapshotInvoiceFeeMode(data.userId, data.stripeFeeResponsibility);
  return await prisma.recurringInvoice.create({
    data: {
      clientId: data.clientId,
      userId: data.userId,
      title: data.title,
      amount: data.amount,
      ...(data.items ? { items: snapshotRecurringItems(data.items) } : {}),
      currency: data.currency,
      interval: data.interval,
      dayOfMonth: data.dayOfMonth,
      dayOfWeek: data.dayOfWeek,
      stripeFeeResponsibility,
      nextSendDate: data.nextSendDate,
      status: 'PENDING',
      sendFirstNow: false,
    },
  });
}

/**
 * Process all due recurring invoices: generate new invoices, attempt auto-payment, send emails.
 */
export async function processDueRecurringInvoices(): Promise<{ processed: number; errors: Array<{ id: string; error: any }> }> {
  const now = new Date();
  const errors: Array<{ id: string; error: any }> = [];

  // Find all recurring invoices that are due
  const dueRecurringInvoices = await prisma.recurringInvoice.findMany({
    where: {
      nextSendDate: { lte: now },
      status: 'ACTIVE', // Only process active recurring invoices
    },
  });

  let processedCount = 0;

  for (const recurringInvoice of dueRecurringInvoices) {
    try {
      // Get the client and user details
      const [client, user] = await Promise.all([
        prisma.client.findUnique({ where: { id: recurringInvoice.clientId } }),
        prisma.user.findUnique({ where: { id: recurringInvoice.userId } }),
      ]);

      if (!client || !user) {
        throw new Error(`Missing client (${recurringInvoice.clientId}) or user (${recurringInvoice.userId})`);
      }

      const snapshots = resolveRecurringItems(recurringInvoice);
      // A deleted catalog product must not stop an agreed recurring charge.
      const productIds = snapshots.flatMap((item) => item.productId ? [item.productId] : []);
      const products = productIds.length ? await prisma.product.findMany({ where: { id: { in: productIds } } }) : [];
      const availableProducts = new Set(products.filter((product) => product.currency.toLowerCase() === 'usd').map((product) => product.id));
      const items = snapshots.map((item) => ({
        ...item,
        productId: item.productId && availableProducts.has(item.productId) ? item.productId : null,
        description: item.description ?? undefined,
      }));

      // Generate a unique invoice number
      const invoiceCount = await prisma.invoice.count({
        where: { userId: recurringInvoice.userId }
      });

      // Create new invoice using the InvoiceService
      const invoice = await createInvoice({
        userId: recurringInvoice.userId,
        clientId: recurringInvoice.clientId,
        title: `${recurringInvoice.title} - ${now.toLocaleDateString()}`,
        issueDate: now,
        dueDate: null, // Could be configurable
        notes: `Recurring invoice from series: ${recurringInvoice.title}`,
        status: InvoiceStatus.OPEN,
        items,
        stripeFeeResponsibility: recurringInvoice.stripeFeeResponsibility,
        recurring: true,
        recurringInterval: recurringInvoice.interval,
        recurringDayOfMonth: recurringInvoice.dayOfMonth,
        recurringDayOfWeek: recurringInvoice.dayOfWeek,
        nextOccurrence: getNextOccurrence(now, recurringInvoice.interval, recurringInvoice.dayOfMonth, recurringInvoice.dayOfWeek),
        invoiceNumber: `SUB-${String(invoiceCount + 1).padStart(4, '0')}`,
        sendEmail: true, // Send invoice email
      });

      // Update the recurring invoice with the next send date
      const nextSendDate = getNextOccurrence(now, recurringInvoice.interval, recurringInvoice.dayOfMonth, recurringInvoice.dayOfWeek);
      
      await prisma.recurringInvoice.update({
        where: { id: recurringInvoice.id },
        data: {
          nextSendDate,
        },
      });

      // Link the generated invoice to the recurring parent
      await prisma.invoice.update({
        where: { id: invoice.id },
        data: { recurringParentId: recurringInvoice.id },
      });

      processedCount++;
    } catch (error: any) {
      console.error(`Failed to process recurring invoice ${recurringInvoice.id}:`, error);
      errors.push({ id: recurringInvoice.id, error: error.message });
    }
  }

  return { processed: processedCount, errors };
}

/**
 * Get the next occurrence date based on the interval
 */
function getNextOccurrence(
  from: Date,
  interval: string,
  dayOfMonth?: number | null,
  dayOfWeek?: number | null
): Date {
  return nextRecurringOccurrence(from, interval, dayOfMonth, dayOfWeek);
}

/**
 * Cancel a recurring invoice subscription
 */
export async function cancelRecurringInvoice(recurringInvoiceId: string): Promise<RecurringInvoice> {
  return await prisma.recurringInvoice.update({
    where: { id: recurringInvoiceId },
    data: {
      status: 'CANCELLED',
    },
  });
}

/**
 * Update a recurring invoice
 */
export async function updateRecurringInvoice(
  recurringInvoiceId: string,
  data: Partial<{
    title: string;
    amount: PrismaTypes.Decimal;
    interval: string;
    dayOfMonth: number | null;
    dayOfWeek: number | null;
    nextSendDate: Date;
    status: string;
  }>
): Promise<RecurringInvoice> {
  return await prisma.recurringInvoice.update({
    where: { id: recurringInvoiceId },
    data,
  });
}
