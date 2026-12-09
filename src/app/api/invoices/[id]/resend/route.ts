import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { sendInvoiceEmail } from '@/lib/email';
import { getCurrentUser } from '@/lib/auth';
import { invoiceVisibilityWhere } from '@/lib/invoice-scope';
import { generateUniqueShortCode } from '@/lib/shortcodes';

type RouteContext = {
  params: Promise<{ id: string }>;
};

async function sendInvoice(req: Request, params: RouteContext['params']) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { id } = await params;
    if (!id) return NextResponse.json({ error: 'Missing invoice id' }, { status: 400 });

    const where = { ...invoiceVisibilityWhere(user), id };
    const invoice = await prisma.invoice.findFirst({
      where,
      include: { client: true, items: true, user: { include: { company: true } } },
    });
    if (!invoice) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    if (invoice.status === 'VOID') return NextResponse.json({ error: 'Restore this invoice before sending it.' }, { status: 409 });

    const queryMode = new URL(req.url).searchParams.get('mode');
    const body = req.method === 'POST' ? await req.json().catch(() => null) : null;
    const requestedMode = typeof body?.mode === 'string' ? body.mode : queryMode;
    const mode = requestedMode?.trim().toLowerCase();

    if (mode === 'manual') {
      if (req.method !== 'POST') return NextResponse.json({ error: 'Use POST to mark invoice delivery.' }, { status: 405 });
      if (!invoice.manuallySentAt) {
        const saved = await prisma.invoice.updateMany({
          where: { ...where, status: { not: 'VOID' }, manuallySentAt: null },
          data: { manuallySentAt: new Date() },
        });
        if (!saved.count && !await prisma.invoice.findFirst({
          where: { ...where, status: { not: 'VOID' }, manuallySentAt: { not: null } },
          select: { id: true },
        })) return NextResponse.json({ error: 'This invoice can no longer be marked sent.' }, { status: 409 });
      }
      return NextResponse.json({ success: true, mode: 'manual' });
    }

    const client = invoice.client;
    if (!client?.email?.trim()) return NextResponse.json({ error: 'Add a client email address before sending.' }, { status: 400 });

    let shortCode = invoice.shortCode;
    if (!shortCode) {
      const generated = await generateUniqueShortCode(prisma);
      const saved = await prisma.invoice.updateMany({
        where: { ...where, shortCode: null, status: { not: 'VOID' } },
        data: { shortCode: generated },
      });
      shortCode = saved.count ? generated : (await prisma.invoice.findFirst({
        where: { ...where, status: { not: 'VOID' } },
        select: { shortCode: true },
      }))?.shortCode ?? null;
      if (!shortCode) return NextResponse.json({ error: 'This invoice can no longer be sent.' }, { status: 409 });
    }

    const dueDays = invoice.dueDate && invoice.issueDate
      ? Math.max(0, Math.round((invoice.dueDate.getTime() - invoice.issueDate.getTime()) / 86400000))
      : 0;
    const emailInvoice = {
      ...invoice,
      shortCode,
      dueDays,
      items: invoice.items.map(item => ({ ...item, amount: item.total ?? Number(item.unitPrice) * Number(item.quantity) })),
    };
    const reminder = mode === 'reminder';
    await sendInvoiceEmail(emailInvoice, client, invoice.user, {
      requireDelivery: true,
      ...(reminder ? {
        reminderSubject: 'Reminder: Invoice #' + invoice.invoiceNumber,
        reminderNotice: 'This is a friendly reminder to review your invoice.',
      } : {}),
    });

    await prisma.$transaction([
      prisma.invoice.update({ where: { id }, data: { sentCount: { increment: 1 } } }),
      prisma.invoice.updateMany({ where: { id, status: 'DRAFT' }, data: { status: 'OPEN' } }),
    ]);

    return NextResponse.json({ success: true, mode: reminder ? 'reminder' : 'original' });
  } catch (error) {
    console.error('Invoice send action failed:', error);
    return NextResponse.json({ error: 'Unable to update invoice delivery. Please try again.' }, { status: 500 });
  }
}

export async function GET(req: Request, { params }: RouteContext) {
  return sendInvoice(req, params);
}

export async function POST(req: Request, { params }: RouteContext) {
  return sendInvoice(req, params);
}
