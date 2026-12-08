import { nextRecurringOccurrence } from '@/lib/recurring-schedule';
// src/app/api/invoices/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { sendInvoiceEmail } from '@/lib/email';
import type { Prisma } from '@prisma/client';
import { getCurrentUser } from '@/lib/auth';
import type { AuthenticatedUser } from '@/lib/auth-filters';
import { generateUniqueShortCode } from '@/lib/shortcodes';
import { resolveAppBaseUrl } from '@/lib/app-url';
import { clientVisibilityWhere } from '@/lib/client-scope';
import { describePlan } from '@/lib/plan';
import { deleteInvoiceRecords } from '@/services/permanent-deletion';
import { snapshotRecurringItems } from '@/lib/invoice-products';
import { validateInvoiceProducts } from '@/lib/invoice-products-server';
import { resolveInvoiceFeeChoice } from '@/lib/invoice-fees';
import { ZodError } from 'zod';

const normalizeInvoiceStatus = (status: unknown) => {
  if (status === 'UNPAID') return 'OPEN';
  return status;
};

function isMissingRecurringFeeColumnError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const maybeCode = (error as { code?: unknown }).code;
  if (maybeCode === 'P2022') return true;
  const message = error instanceof Error ? error.message : String(error);
  return message.includes('stripeFeeResponsibility');
}

async function findInvoiceWithRelations(where: any) {
  try {
    return await prisma.invoice.findFirst({
      where,
      include: {
        client: true,
        items: true,
        recurringParent: { select: { stripeFeeResponsibility: true } },
        user: { include: { company: true } },
      },
    });
  } catch (error) {
    if (!isMissingRecurringFeeColumnError(error)) {
      throw error;
    }
    return prisma.invoice.findFirst({
      where,
      include: {
        client: true,
        items: true,
        user: { include: { company: true } },
      },
    });
  }
}

async function findUpdatedInvoiceWithRelations(id: string) {
  try {
    return await prisma.invoice.findUnique({
      where: { id },
      include: {
        client: { include: { portalUser: true } },
        items: true,
        recurringParent: { select: { stripeFeeResponsibility: true } },
        user: { include: { company: true } },
      },
    });
  } catch (error) {
    if (!isMissingRecurringFeeColumnError(error)) {
      throw error;
    }
    return prisma.invoice.findUnique({
      where: { id },
      include: {
        client: { include: { portalUser: true } },
        items: true,
        user: { include: { company: true } },
      },
    });
  }
}

async function getInvoiceHandler(user: AuthenticatedUser, id: string) {
  const companyId = user.companyId ?? user.company?.id ?? null;
  const isSuperAdmin = user.role === 'SUPERADMIN';
  const isOwnerOrAdmin = user.role === 'OWNER' || user.role === 'ADMIN';

  const invoice = await findInvoiceWithRelations(
    isSuperAdmin
      ? { id }
      : isOwnerOrAdmin && companyId
      ? { id, user: { companyId } }
      : { id, userId: user.id }
  );
  
  if (!invoice) {
    return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
  }

  const servicePaid = Math.max(0, Math.min(invoice.amountPaid ?? 0, invoice.total ?? 0));
  const serviceRefundableAmount = Math.max(0, servicePaid - (invoice.amountRefunded ?? 0));

  return NextResponse.json({
    ...invoice,
    serviceAmountPaid: servicePaid,
    serviceRefundableAmount,
    refundPolicy: {
      feeRefundable: false,
      note: 'Refunds apply to service amount only. Processing fees are non-refundable.',
    },
  });
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  
  const { id } = await params;
  return getInvoiceHandler(user, id);
}

async function updateInvoiceHandler(request: Request, user: AuthenticatedUser, id: string) {
  try {
    const body = await request.json();
    const shouldSendEmail = body.sendEmail === true;

    type InvoiceItemCreatePayload = {
      productId: string | null;
      name: string;
      description: string;
      quantity: number;
      unitPrice: number;
      taxRate: number;
      total: number;
    };

    const itemsInput = Array.isArray(body.items) ? body.items : [];

    const itemsForCreate: InvoiceItemCreatePayload[] = itemsInput.map((item: any) => {
      const quantity = Number(item.quantity ?? 1) || 1;
      const unitPrice = Number(item.unitPrice ?? 0) || 0;
      const taxRate = Number(item.taxRate ?? 0) || 0;
      const lineSubtotal = quantity * unitPrice;
      return {
        productId: typeof item.productId === 'string' ? item.productId.trim() || null : null,
        name: item.name ?? item.description ?? 'Item',
        description: item.description ?? item.name ?? '',
        quantity,
        unitPrice,
        taxRate,
        total: Number((lineSubtotal + Number((lineSubtotal * taxRate / 100).toFixed(2))).toFixed(2)),
      };
    });

    if (!itemsForCreate.length || itemsForCreate.some((item) =>
      !Number.isInteger(item.quantity) || item.quantity < 1 ||
      !Number.isFinite(item.unitPrice) || item.unitPrice < 0 ||
      !Number.isFinite(item.taxRate) || item.taxRate < 0
    )) return NextResponse.json({ error: 'Valid invoice line items are required.' }, { status: 400 });
    const subTotal = Number(itemsForCreate.reduce((sum, item) => sum + Number((item.quantity * item.unitPrice).toFixed(2)), 0).toFixed(2));
    const taxAmount = Number(itemsForCreate.reduce((sum, item) => sum + Number((item.quantity * item.unitPrice * item.taxRate / 100).toFixed(2)), 0).toFixed(2));
    const total = Number((subTotal + taxAmount).toFixed(2));

    const companyId = user.companyId ?? user.company?.id ?? null;
    const isSuperAdmin = user.role === 'SUPERADMIN';
    const isOwnerOrAdmin = user.role === 'OWNER' || user.role === 'ADMIN';

    // Verify the user can access this invoice.
    const existing = await prisma.invoice.findFirst({
      where: isSuperAdmin
        ? { id }
        : isOwnerOrAdmin && companyId
        ? { id, user: { companyId } }
        : { id, userId: user.id },
      include: { items: { select: { productId: true } } },
    });
    
    if (!existing) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });

    if (body.recurring === true && !existing.recurring && describePlan(user).effectiveTier !== 'PRO') {
      return NextResponse.json(
        { error: 'Recurring invoices require Pro or an active Pro Trial.' },
        { status: 403 },
      );
    }

    const requestedClientId = typeof body.clientId === 'string' ? body.clientId.trim() : '';
    let clientIdUpdate: string | undefined;
    if (!existing.clientId) {
      if (!requestedClientId) {
        return NextResponse.json(
          { error: 'Please select a client before saving invoice.' },
          { status: 400 }
        );
      }
      const client = await prisma.client.findFirst({
        where: { id: requestedClientId, ...clientVisibilityWhere(user) },
        select: { id: true },
      });
      if (!client) {
        return NextResponse.json({ error: 'Client not found' }, { status: 404 });
      }
      clientIdUpdate = client.id;
    } else if (requestedClientId && requestedClientId !== existing.clientId) {
      return NextResponse.json(
        { error: 'Client cannot be changed after invoice creation' },
        { status: 400 }
      );
    }

    try {
      await validateInvoiceProducts(itemsForCreate, {
        recurring: body.recurring === undefined ? existing.recurring : Boolean(body.recurring),
        interval: body.recurringInterval ?? existing.recurringInterval,
        preservedProductIds: (body.recurring === undefined || Boolean(body.recurring) === existing.recurring) && (!body.recurringInterval || body.recurringInterval === existing.recurringInterval)
          ? (existing.items ?? []).flatMap(item => item.productId ? [item.productId] : []) : [],
      });
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : 'Invalid product' }, { status: 400 });
    }
    if (body.applyToRecurring === true && body.recurring !== true) {
      return NextResponse.json({ error: 'Enable recurring invoices before updating future line items.' }, { status: 400 });
    }
    if (body.recurring === true && (!existing.recurring || body.applyToRecurring === true) && !existing.recurringParentId && (!body.nextOccurrence || !body.recurringInterval)) {
      return NextResponse.json({ error: 'A recurring schedule is required to update future line items.' }, { status: 400 });
    }

    const shortCode = existing.shortCode || (await generateUniqueShortCode(prisma));

    const requestedStatus = normalizeInvoiceStatus(body.status) as any;
    const nextStatus =
      existing.status !== 'DRAFT' && requestedStatus === 'DRAFT'
        ? existing.status
        : (requestedStatus ?? existing.status);

    const nextSentCount =
      shouldSendEmail ? (existing.sentCount ?? 0) + 1 : existing.sentCount ?? 0;

    const recurringFeeResponsibility =
      resolveInvoiceFeeChoice(body.stripeFeeResponsibility ?? body.recurringFeeResponsibility, user.company?.stripeFeeResponsibility, existing.stripeFeeResponsibility);

    const scheduleChanged = body.applyToRecurring === true && existing.recurringParentId && (
      (body.recurringInterval && body.recurringInterval !== existing.recurringInterval) ||
      (body.recurringDayOfMonth != null && body.recurringDayOfMonth !== existing.recurringDayOfMonth) ||
      (body.recurringDayOfWeek != null && body.recurringDayOfWeek !== existing.recurringDayOfWeek)
    );
    const nextSeriesDate = scheduleChanged
      ? nextRecurringOccurrence(new Date(), body.recurringInterval ?? existing.recurringInterval ?? 'month', body.recurringDayOfMonth, body.recurringDayOfWeek)
      : null;

    const updateData = {
      stripeFeeResponsibility: recurringFeeResponsibility,
      title: body.title?.trim() ? body.title.trim() : null,
      issueDate: body.issueDate ? new Date(body.issueDate) : undefined,
      dueDate: body.dueDate === null ? null : body.dueDate ? new Date(body.dueDate) : undefined,
      notes: body.notes?.trim() ? body.notes.trim() : null,
      recurring: body.recurring ?? false,
      recurringInterval: body.recurringInterval ?? null,
      recurringDayOfMonth: body.recurringDayOfMonth ?? null,
      recurringDayOfWeek: body.recurringDayOfWeek ?? null,
      nextOccurrence: nextSeriesDate ?? (body.nextOccurrence ? new Date(body.nextOccurrence) : null),
      ...(clientIdUpdate ? { clientId: clientIdUpdate } : {}),
      status: nextStatus,
      sentCount: nextSentCount,
      shortCode,
      subTotal,
      taxRate: 0,
      taxAmount,
      total,
      items: {
        deleteMany: {},
        create: itemsForCreate,
      },
    };

    // Keep the edited invoice and explicitly requested future billing changes atomic.
    const updated: any = await prisma.$transaction(async (tx) => {
      const invoice = await tx.invoice.update({
        where: { id },
        data: updateData,
        include: {
          client: { include: { portalUser: true } },
          items: true,
          recurringParent: { select: { stripeFeeResponsibility: true } },
          user: { include: { company: true } },
        },
      });
      if (invoice.recurring && invoice.recurringParentId && body.applyToRecurring === true) {
        await tx.recurringInvoice.updateMany({
          where: { id: invoice.recurringParentId, userId: invoice.userId },
          data: {
            stripeFeeResponsibility: recurringFeeResponsibility,
            ...(nextSeriesDate ? {
              interval: body.recurringInterval ?? existing.recurringInterval ?? 'month',
              dayOfMonth: body.recurringDayOfMonth ?? null,
              dayOfWeek: body.recurringDayOfWeek ?? null,
              nextSendDate: nextSeriesDate,
            } : {}),
            ...(body.applyToRecurring === true ? {
              items: snapshotRecurringItems(itemsForCreate),
              amount: total,
            } : {}),
          },
        });
      } else if (invoice.recurring && (!existing.recurring || body.applyToRecurring === true)) {
        // Older saved recurring invoices may have no linked schedule.
        const schedule = await tx.recurringInvoice.create({ data: {
          userId: invoice.userId,
          clientId: invoice.clientId,
          title: invoice.title || 'Recurring invoice',
          amount: total,
          items: snapshotRecurringItems(itemsForCreate),
          currency: invoice.currency || 'USD',
          interval: invoice.recurringInterval,
          dayOfMonth: invoice.recurringDayOfMonth,
          dayOfWeek: invoice.recurringDayOfWeek,
          nextSendDate: invoice.nextOccurrence,
          stripeFeeResponsibility: recurringFeeResponsibility,
          status: 'PENDING',
          sendFirstNow: false,
        } });
        await tx.invoice.update({ where: { id }, data: { recurringParentId: schedule.id } });
        invoice.recurringParentId = schedule.id;
      }
      return invoice;
    });

    if (shouldSendEmail) {
      const dueDays =
        updated.dueDate != null
          ? Math.max(
              0,
              Math.round(
                (new Date(updated.dueDate).getTime() - new Date(updated.issueDate).getTime()) / (1000 * 60 * 60 * 24)
              )
            )
          : 0;

      const emailInvoice = {
        ...updated,
        dueDays,
        items: updated.items.map((item) => ({
          ...item,
          amount: item.total ?? Number(item.unitPrice) * Number(item.quantity),
        })),
      };
      await sendInvoiceEmail(emailInvoice, updated.client, updated.user);
    }
    
    // Generate and store PDF if status is changing to SENT or OPEN and no PDF exists yet
    if (shouldSendEmail && !updated.pdfUrl) {
      // Import needed modules locally to avoid circular dependencies
      const { InvoicePDF } = await import('@/components/InvoicePDF');
      const { renderToBuffer } = await import('@react-pdf/renderer');
      const { uploadToCloudinary, generatePublicId } = await import('@/lib/cloudinary');
      const React = await import('react');
      
      // Generate PDF
      const portalToken = updated.client?.portalUser?.portalToken ?? null;
      const portalLink = portalToken
        ? `${resolveAppBaseUrl()}/client/${encodeURIComponent(portalToken)}`
        : null;
      const pdfElement = React.createElement(InvoicePDF as any, { 
        invoice: updated, 
        client: updated.client, 
        user: updated.user,
        portalLink,
      });
      
      const pdfBuffer = await renderToBuffer(pdfElement as any);
      
      // Generate a unique public ID for Cloudinary
      const publicId = generatePublicId('invoice', updated.id);
      
      try {
        // Upload to Cloudinary
        const result = await uploadToCloudinary(pdfBuffer, publicId, 'raw');
        const pdfUrl = result.secure_url;
        
        // Update the invoice with the PDF URL
        await prisma.invoice.update({
          where: { id: updated.id },
          data: { pdfUrl }
        });
        
        // Refresh the updated invoice to include the pdfUrl
        const refreshedInvoice = await findUpdatedInvoiceWithRelations(updated.id);
        
        return NextResponse.json(refreshedInvoice);
      } catch (error) {
        console.error('PDF upload failed:', error);
        // Still return the updated invoice even if PDF upload fails
        return NextResponse.json(updated);
      }
    }

    return NextResponse.json(updated);
  } catch (error: any) {
    if (error instanceof ZodError) return NextResponse.json({ error: 'Select a valid Stripe processing fee setting.' }, { status: 400 });
    console.error('Update invoice failed:', error);
    return NextResponse.json({ error: 'Failed to update invoice', details: error?.message || String(error) }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  
  const { id } = await params;
  return updateInvoiceHandler(request, user, id);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  
  const { id } = await params;
  
  try {
    const companyId = user.companyId ?? user.company?.id ?? null;
    const isSuperAdmin = user.role === 'SUPERADMIN';
    const isOwnerOrAdmin = user.role === 'OWNER' || user.role === 'ADMIN';

    // Verify the user can access this invoice
    const existing = await prisma.invoice.findFirst({
      where: isSuperAdmin
        ? { id }
        : isOwnerOrAdmin && companyId
        ? { id, user: { companyId } }
        : { id, userId: user.id },
      select: {
        id: true,
        status: true,
      },
    });
    
    if (!existing) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });

    const result = await prisma.$transaction(async (tx) => deleteInvoiceRecords(tx, { id: existing.id }));
    return NextResponse.json({ ok: true, action: 'deleted' as const, ...result });
  } catch (error: any) {
    console.error('Delete invoice failed:', error);
    return NextResponse.json({ error: 'Failed to delete invoice', details: error?.message || String(error) }, { status: 500 });
  }
}
