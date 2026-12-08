// src/app/api/invoices/[id]/mark-paid/route.ts
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { sendInvoiceEmail } from '@/lib/email';
import { getCurrentUser } from '@/lib/auth';
import { PaymentProvider, PaymentStatus, Prisma } from '@prisma/client';
import { reconcileInvoiceStatus } from '@/lib/payments';
import { parsePaidDate } from '@/lib/paid-date';

type RouteContext = {
  params: Promise<{ id: string }>;
};

const toErrorMessage = (err: unknown) => (err instanceof Error ? err.message : 'Unknown error');
const MANUAL_PAYMENT_METHODS = ['venmo', 'zelle', 'check', 'cash', 'other'] as const;
type ManualPaymentMethod = (typeof MANUAL_PAYMENT_METHODS)[number];

const isManualPaymentMethod = (value: unknown): value is ManualPaymentMethod =>
  typeof value === 'string' && MANUAL_PAYMENT_METHODS.includes(value as ManualPaymentMethod);

export async function POST(req: Request, { params }: RouteContext) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const isOwnerOrAdmin = user.role === 'OWNER' || user.role === 'ADMIN';
    const companyId = user.companyId ?? user.company?.id ?? null;

    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const paymentMethodRaw = body?.paymentMethod;
    const otherPaymentMethodRaw =
      typeof body?.otherPaymentMethod === 'string' ? body.otherPaymentMethod.trim() : '';

    if (!isManualPaymentMethod(paymentMethodRaw)) {
      return NextResponse.json(
        { error: 'Select a payment method: Venmo, Zelle, Check, Cash, or Other.' },
        { status: 400 },
      );
    }

    if (paymentMethodRaw === 'other' && !otherPaymentMethodRaw) {
      return NextResponse.json(
        { error: 'Enter the custom payment method when selecting Other.' },
        { status: 400 },
      );
    }
    const paidAt = body.paidAt === undefined ? new Date() : parsePaidDate(body.paidAt);
    if (!paidAt) return NextResponse.json({ error: 'Choose a valid paid date.' }, { status: 400 });
    const invoice = await prisma.invoice.findFirst({
      where: isOwnerOrAdmin
        ? { id, user: { companyId: companyId ?? undefined } }
        : { id, userId: user.id },
      include: { client: true, items: true, user: { include: { company: true } } },
    });
    if (!invoice) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    if (invoice.status === 'PAID') {
      return NextResponse.json({ ok: true, status: 'PAID', paidAt: invoice.paidAt?.toISOString() });
    }

    const clientId = invoice.clientId ?? invoice.client?.id;
    if (!clientId) {
      return NextResponse.json({ error: 'Invoice missing client record' }, { status: 400 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const existingPayment = await tx.payment.findFirst({
        where: { invoiceId: id, provider: PaymentProvider.manual, status: PaymentStatus.succeeded },
      });
      const metadata = {
        ...(existingPayment?.metadata && typeof existingPayment.metadata === 'object' && !Array.isArray(existingPayment.metadata) ? existingPayment.metadata : {}),
        manualPaymentMethod: paymentMethodRaw,
        manualPaymentMethodOther: paymentMethodRaw === 'other' ? otherPaymentMethodRaw : null,
      };
      if (!existingPayment) {
        await tx.payment.create({ data: {
          clientId, invoiceId: id, provider: PaymentProvider.manual, status: PaymentStatus.succeeded,
          amount: new Prisma.Decimal(invoice.total ?? 0), currency: invoice.currency ?? 'USD', paidAt, metadata,
        } });
      } else {
        await tx.payment.update({ where: { id: existingPayment.id }, data: { paidAt, metadata } });
      }
      const reconciled = await reconcileInvoiceStatus(id, tx, paidAt);
      if (!reconciled) throw new Error('Invoice disappeared after update');
      if (invoice.recurringParentId && reconciled.status === 'PAID') {
        await tx.recurringInvoice.updateMany({
          where: { id: invoice.recurringParentId, status: 'PENDING' },
          data: { status: 'ACTIVE', firstPaidAt: paidAt },
        });
      }
      return tx.invoice.findUnique({ where: { id }, include: { client: true, items: true, user: { include: { company: true } } } });
    });
    if (!updated) return NextResponse.json({ error: 'Invoice disappeared after update' }, { status: 500 });

    const dueDays =
      updated.dueDate != null
        ? Math.max(
            0,
            Math.round(
              (new Date(updated.dueDate).getTime() - new Date(updated.issueDate).getTime()) /
                (1000 * 60 * 60 * 24)
            )
          )
        : 0;

    const emailInvoice = {
      ...updated,
      dueDays,
      items: (updated.items as any[]).map((item: any) => ({
        ...item,
        amount: item.total ?? Number(item.unitPrice) * Number(item.quantity),
      })),
    };

    // Fire-and-forget: send paid receipt email after responding
    setTimeout(() => {
      sendInvoiceEmail(emailInvoice, updated.client, updated.user).catch((err) => {
        console.error('Failed to send paid receipt', err);
      });
    }, 0);

    return NextResponse.json({ ok: true, status: 'PAID', paidAt: updated.paidAt?.toISOString() });
  } catch (err) {
    console.error('Mark invoice paid failed', err);
    return NextResponse.json({ error: toErrorMessage(err) }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: RouteContext) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const isOwnerOrAdmin = user.role === 'OWNER' || user.role === 'ADMIN';
    const companyId = user.companyId ?? user.company?.id ?? null;

    const { id } = await params;
    const invoice = await prisma.invoice.findFirst({
      where: isOwnerOrAdmin
        ? { id, user: { companyId: companyId ?? undefined } }
        : { id, userId: user.id },
      include: { client: true, items: true, user: { include: { company: true } } },
    });
    if (!invoice) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    if (invoice.status !== 'PAID') {
      return NextResponse.json({ ok: true, status: invoice.status });
    }

    await prisma.payment.deleteMany({
      where: {
        invoiceId: id,
        provider: PaymentProvider.manual,
        status: PaymentStatus.succeeded,
      },
    });

    await reconcileInvoiceStatus(id);
    const refreshed = await prisma.invoice.findUnique({ where: { id } });
    const nextStatus = refreshed?.status ?? 'OPEN';
    return NextResponse.json({ ok: true, status: nextStatus });
  } catch (err) {
    console.error('Unmark invoice paid failed', err);
    return NextResponse.json({ error: toErrorMessage(err) }, { status: 500 });
  }
}
