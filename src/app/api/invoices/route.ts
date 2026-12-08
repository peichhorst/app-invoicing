import { validateInvoiceProducts } from '@/lib/invoice-products-server';
﻿// src/app/api/invoices/route.ts
import prisma from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { getCurrentUser } from '@/lib/auth';
import { clientVisibilityWhere } from '@/lib/client-scope';
import { createInvoice } from '@/services/InvoiceService';
import { createRecurringInvoiceSchedule } from '@/services/SubscriptionService';
import { InvoiceStatus } from '@/lib/prisma-types';
import { describePlan } from '@/lib/plan';
import { invoiceFeeChoiceSchema, resolveInvoiceFeeChoice } from '@/lib/invoice-fees';
import { ZodError } from 'zod';
import { deleteInvoiceRecords, invoiceDeletionScope } from '@/services/permanent-deletion';

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (body.recurring && describePlan(currentUser).effectiveTier !== 'PRO') {
      return NextResponse.json(
        { error: 'Recurring invoices require Pro or an active Pro Trial.' },
        { status: 403 },
      );
    }

    const requestedClientId = typeof body.clientId === 'string' ? body.clientId.trim() : '';
    if (!requestedClientId) {
      return NextResponse.json({ error: 'Please select a client before saving invoice.' }, { status: 400 });
    }

    const client = await prisma.client.findFirst({
      where: { id: requestedClientId, ...clientVisibilityWhere(currentUser) },
      select: { id: true },
    });

    if (!client) {
      return NextResponse.json({ error: 'Client not found' }, { status: 404 });
    }

    const itemsInput = Array.isArray(body.items) ? body.items : [];
    const items = itemsInput.map((item: any) => ({
      productId: typeof item.productId === 'string' ? item.productId.trim() || null : null,
      name: item.name ?? item.description ?? 'Item',
      description: item.description ?? item.name ?? '',
      quantity: Number(item.quantity ?? 1) || 1,
      unitPrice: Number(item.unitPrice ?? 0) || 0,
      taxRate:
        item.taxRate === null || typeof item.taxRate === 'undefined'
          ? null
          : Number(item.taxRate) || 0,
    }));

    const feeChoice = invoiceFeeChoiceSchema.parse(body.stripeFeeResponsibility ?? (body.recurring ? body.recurringFeeResponsibility : undefined));
    // Use InvoiceService to create invoice with proper totals
    try {
      await validateInvoiceProducts(items, { recurring: Boolean(body.recurring), interval: body.recurringInterval });
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : 'Invalid product selection.' }, { status: 400 });
    }
    const invoice = await createInvoice({
      userId: currentUser.id,
      clientId: client.id,
      title: body.title,
      issueDate: body.issueDate ? new Date(body.issueDate) : new Date(),
      dueDate: body.dueDate ? new Date(body.dueDate) : null,
      notes: body.notes,
      status: InvoiceStatus.OPEN,
      stripeFeeResponsibility: feeChoice,
      items,
      recurring: Boolean(body.recurring),
      recurringInterval: body.recurringInterval ?? null,
      recurringDayOfMonth: body.recurringDayOfMonth ?? null,
      recurringDayOfWeek: body.recurringDayOfWeek ?? null,
      nextOccurrence: body.nextOccurrence ? new Date(body.nextOccurrence) : null,
      invoiceNumber: body.invoiceNumber,
      sendEmail: true,
    });

    const recurringFeeResponsibility =
      invoice.stripeFeeResponsibility ?? resolveInvoiceFeeChoice(feeChoice, currentUser.company?.stripeFeeResponsibility);

    // If recurring, create the recurring invoice record using SubscriptionService
    if (body.recurring && body.recurringInterval && body.nextOccurrence) {
      const recurringInvoice = await createRecurringInvoiceSchedule({
        clientId: client.id,
        userId: currentUser.id,
        title: (body.title?.trim() || body.notes?.trim()) || 'Recurring invoice',
        amount: new Prisma.Decimal(invoice.total),
        currency: invoice.currency ?? 'USD',
        interval: body.recurringInterval,
        dayOfMonth:
          body.recurringInterval && ['month', 'quarter', 'year'].includes(body.recurringInterval)
            ? body.recurringDayOfMonth ?? null
            : null,
        dayOfWeek: body.recurringInterval === 'week' ? body.recurringDayOfWeek ?? null : null,
        stripeFeeResponsibility: recurringFeeResponsibility,
        nextSendDate: new Date(body.nextOccurrence),
        items,
      });

      // Link the invoice to the recurring parent
      await prisma.invoice.update({
        where: { id: invoice.id },
        data: { recurringParentId: recurringInvoice.id },
      });
    }

    return NextResponse.json(invoice, { status: 201 });
  } catch (error: any) {
    if (error instanceof ZodError) return NextResponse.json({ error: 'Select a valid Stripe processing fee setting.' }, { status: 400 });
    console.error('Invoice creation failed:', error);
    const details = error?.message ?? 'Unknown error';
    if (
      details.includes('already in use') ||
      (details.includes('Unique constraint failed') && details.includes('invoiceNumber'))
    ) {
      return NextResponse.json(
        { error: 'Invoice number already exists. Please use a different invoice number.' },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to create invoice', details },
      { status: 500 }
    );
  }
}

/** Permanently delete all invoices in the caller's billing scope, independent of list filters. */
export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (body?.confirmation !== 'DELETE_ALL_INVOICES') {
    return NextResponse.json({ error: 'Confirm permanent deletion of all invoices.' }, { status: 400 });
  }
  try {
    const scope = invoiceDeletionScope(user);
    const result = await prisma.$transaction(async (tx) => {
      const deleted = await deleteInvoiceRecords(tx, scope);
      // Include pending schedules without invoices so cleared billing does not restart.
      const orphanSchedules = await tx.recurringInvoice.deleteMany({
        where: { ...scope, invoices: { none: {} } },
      });
      return { ...deleted, deletedSchedules: deleted.deletedSchedules + orphanSchedules.count };
    });
    return NextResponse.json({ ok: true, action: 'deleted', ...result });
  } catch (error) {
    console.error('Bulk invoice deletion failed:', error);
    return NextResponse.json({ error: 'Failed to delete invoices. No changes were saved.' }, { status: 500 });
  }
}
