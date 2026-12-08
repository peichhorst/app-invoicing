import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const isOwnerOrAdmin = user.role === 'OWNER' || user.role === 'ADMIN';
  const companyId = user.companyId ?? user.company?.id;

  const scope = isOwnerOrAdmin && companyId ? { user: { companyId } } : { userId: user.id };
  const where = { ...scope, status: 'PAID' as const };

  try {
    const [count, lastPaid, refund] = await Promise.all([
      prisma.invoice.count({ where }),
      prisma.invoice.findFirst({
        where,
        orderBy: { updatedAt: 'desc' },
        select: {
          id: true,
          invoiceNumber: true,
          updatedAt: true,
          client: {
            select: {
              companyName: true,
              contactName: true,
            },
          },
        },
      }),
      prisma.payment.findFirst({
        where: { invoice: scope, refundedAmount: { gt: 0 }, status: { in: ['refunded', 'partially_refunded'] } },
        orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
        select: {
          id: true, updatedAt: true, refundedAmount: true,
          invoice: { select: { id: true, invoiceNumber: true, status: true, client: { select: { companyName: true, contactName: true } } } },
        },
      }),
    ]);

    return NextResponse.json({
      viewerId: user.id,
      paidCount: count,
      lastPaid: lastPaid
        ? {
            id: lastPaid.id,
            invoiceNumber: lastPaid.invoiceNumber,
            clientName:
              lastPaid.client?.companyName ||
              lastPaid.client?.contactName ||
              null,
            timestamp: lastPaid.updatedAt.getTime(),
          }
        : null,
      lastRefund: refund ? {
        id: refund.id, amount: refund.refundedAmount, timestamp: refund.updatedAt.getTime(),
        invoiceId: refund.invoice.id, invoiceNumber: refund.invoice.invoiceNumber,
        status: refund.invoice.status,
        clientName: refund.invoice.client?.companyName || refund.invoice.client?.contactName,
      } : null,
    });
  } catch (error) {
    console.error('Error fetching paid invoice status:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
