import { parsePaidDate } from '@/lib/paid-date';
import { settledPaymentStatuses } from '@/lib/invoice-status';
import { PaymentProvider } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import React from 'react';
import { renderToBuffer } from '@react-pdf/renderer';
import { InvoicePDF } from '@/components/InvoicePDF';
import { uploadToCloudinary, generatePublicId } from '@/lib/cloudinary';
import { resolveAppBaseUrl } from '@/lib/app-url';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  const invoice = await prisma.invoice.findUnique({
    where: { id },
    include: { user: { select: { id: true, companyId: true } } },
  });
  if (!invoice) {
    return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
  }

  const isPlatformAdmin = user.role === 'SUPERADMIN';
  const isOwnerOrAdmin = user.role === 'OWNER' || user.role === 'ADMIN';
  if (
    !isPlatformAdmin &&
    !(
      isOwnerOrAdmin &&
      user.companyId &&
      invoice.user.companyId &&
      user.companyId === invoice.user.companyId
    ) &&
    invoice.userId !== user.id
  ) {
    console.error('Forbidden paid-date update', {
      actor: user.id,
      invoiceUser: invoice.userId,
      company: user.companyId,
      invoiceCompany: invoice.user.companyId,
    });
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  if (!['PAID', 'PARTIALLY_REFUNDED', 'REFUNDED'].includes(invoice.status)) {
    return NextResponse.json({ error: 'Only paid invoices have a paid date.' }, { status: 400 });
  }
  const payload = await request.json().catch(() => null);
  const paidAt = parsePaidDate(payload?.paidAt);
  if (!paidAt) return NextResponse.json({ error: 'Choose a valid paid date.' }, { status: 400 });

  const updated = await prisma.$transaction(async (tx) => {
    const latestPayment = await tx.payment.findFirst({
      where: { invoiceId: invoice.id, status: { in: [...settledPaymentStatuses] } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: { id: true, provider: true },
    });
    if (latestPayment?.provider !== PaymentProvider.manual) return null;
    await tx.payment.update({ where: { id: latestPayment.id }, data: { paidAt } });
    return tx.invoice.update({ where: { id: invoice.id, status: invoice.status }, data: { paidAt } });
  }, { isolationLevel: 'Serializable' }).catch((error: unknown) => {
    const code = (error as { code?: string } | null)?.code;
    if (code === 'P2025' || code === 'P2034') return undefined;
    throw error;
  });
  if (updated === undefined) {
    return NextResponse.json({ error: 'The invoice changed. Refresh and try again.' }, { status: 409 });
  }
  if (!updated) {
    return NextResponse.json({ error: 'Only manually recorded payments can have their paid date changed.' }, { status: 409 });
  }

  try {
    const invoiceWithRelations = await prisma.invoice.findUnique({
      where: { id: invoice.id },
      include: {
        client: { include: { portalUser: true } },
        items: true,
        recurringParent: { select: { stripeFeeResponsibility: true } },
        user: { include: { company: true } },
      },
    });

    if (invoiceWithRelations) {
      const portalToken = invoiceWithRelations.client?.portalUser?.portalToken ?? null;
      const portalLink = portalToken
        ? `${resolveAppBaseUrl()}/client/${encodeURIComponent(portalToken)}`
        : null;

      const pdfElement = React.createElement(InvoicePDF as any, {
        invoice: invoiceWithRelations,
        client: invoiceWithRelations.client,
        user: invoiceWithRelations.user,
        portalLink,
      }) as React.ReactElement;

      const pdfBuffer = await renderToBuffer(pdfElement as any);
      const publicId = generatePublicId('invoice', invoiceWithRelations.id);
      const result = await uploadToCloudinary(pdfBuffer, publicId, 'raw');

      await prisma.invoice.update({
        where: { id: invoiceWithRelations.id },
        data: { pdfUrl: result.secure_url },
      });
    }
  } catch (error) {
    console.error('Failed to refresh invoice PDF after paid-date update', error);
  }

  return NextResponse.json({ paidAt: updated.paidAt?.toISOString() });
}

export function GET() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}
