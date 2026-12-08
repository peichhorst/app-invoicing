import { NextResponse } from 'next/server';
import React from 'react';
import { renderToBuffer } from '@react-pdf/renderer';
import { InvoiceStatus } from '@prisma/client';
import prisma from '@/lib/prisma';
import { InvoicePDF } from '@/components/InvoicePDF';
import { resolveAppBaseUrl } from '@/lib/app-url';

type RouteContext = {
  params: Promise<{ slug: string }>;
};

const toSafeFilePart = (value?: string | null) =>
  (value || 'Unknown')
    .trim()
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, ' ')
    .slice(0, 60) || 'Unknown';

export async function GET(_req: Request, { params }: RouteContext) {
  const { slug } = await params;
  if (!slug) {
    return NextResponse.json({ error: 'Missing invoice slug' }, { status: 400 });
  }

  const invoiceSelect = {
    id: true,
    shortCode: true,
    invoiceNumber: true,
    title: true,
    notes: true,
    issueDate: true,
    dueDate: true,
    paidAt: true,
    updatedAt: true,
    status: true,
    sentCount: true,
    recurring: true,
    currency: true,
    total: true,
    subTotal: true,
    taxAmount: true,
    amountPaid: true,
    pdfUrl: true,
    items: {
      select: {
        id: true,
        name: true,
        description: true,
        quantity: true,
        unitPrice: true,
        taxRate: true,
        total: true,
      },
    },
    client: {
      select: {
        contactName: true,
        companyName: true,
        email: true,
        portalUser: {
          select: {
            portalToken: true,
          },
        },
      },
    },
    user: {
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        companyName: true,
        mailToAddressEnabled: true,
        mailToAddressTo: true,
        stripeAccountId: true,
        stripePublishableKey: true,
        venmoHandle: true,
        zelleHandle: true,
        company: {
          select: {
            mailToAddressEnabled: true,
            mailToAddressTo: true,
            name: true,
            logoUrl: true,
            email: true,
            phone: true,
            addressLine1: true,
            addressLine2: true,
            city: true,
            state: true,
            postalCode: true,
            country: true,
            stripeAccountId: true,
            stripePublishableKey: true,
            venmoHandle: true,
            zelleHandle: true,
          },
        },
      },
    },
  } as const;

  const invoice = await prisma.invoice.findFirst({
    where: { shortCode: slug, status: { notIn: [InvoiceStatus.VOID, InvoiceStatus.DRAFT] } },
    select: invoiceSelect,
  });

  if (!invoice) {
    return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
  }

  const portalToken = invoice.client?.portalUser?.portalToken ?? null;
  const portalLink = portalToken
    ? `${resolveAppBaseUrl()}/client/${encodeURIComponent(portalToken)}`
    : null;

  const pdfElement = React.createElement(InvoicePDF as any, {
    invoice,
    client: invoice.client,
    user: invoice.user,
    portalLink,
  }) as React.ReactElement;

  const pdfBuffer = await renderToBuffer(pdfElement as any);
  const body = new Uint8Array(pdfBuffer);
  const companyName = toSafeFilePart(
    invoice.user?.company?.name ?? invoice.user?.companyName ?? invoice.user?.name
  );
  const clientName = toSafeFilePart(
    invoice.client?.companyName ?? invoice.client?.contactName ?? invoice.client?.email
  );
  const invoiceNumber = toSafeFilePart(invoice.invoiceNumber);
  const filename = `${companyName} - ${clientName} - Invoice ${invoiceNumber}.pdf`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  });
}
