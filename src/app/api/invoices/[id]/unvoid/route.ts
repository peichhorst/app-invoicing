import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;

  try {
    const companyId = user.companyId ?? user.company?.id ?? null;
    const isSuperAdmin = user.role === 'SUPERADMIN';
    const isOwnerOrAdmin = user.role === 'OWNER' || user.role === 'ADMIN';

    const invoice = await prisma.invoice.findFirst({
      where: isSuperAdmin
        ? { id }
        : isOwnerOrAdmin && companyId
        ? { id, user: { companyId } }
        : { id, userId: user.id },
      select: { id: true, status: true },
    });

    if (!invoice) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    if (invoice.status !== 'VOID') {
      return NextResponse.json({ error: 'Only voided invoices can be unvoided' }, { status: 400 });
    }

    const updated = await prisma.invoice.update({
      where: { id },
      data: { status: 'OPEN' },
      select: { id: true, status: true },
    });

    return NextResponse.json({ ok: true, invoice: updated });
  } catch (error: any) {
    console.error('Unvoid invoice failed:', error);
    return NextResponse.json(
      { error: 'Failed to unvoid invoice', details: error?.message || String(error) },
      { status: 500 },
    );
  }
}
