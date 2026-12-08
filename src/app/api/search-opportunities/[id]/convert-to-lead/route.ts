import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user?.companyId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const opportunity = await prisma.searchOpportunity.findFirst({
      where: { id, companyId: user.companyId },
      include: { lead: true },
    });

    if (!opportunity) {
      return NextResponse.json({ error: 'Opportunity not found' }, { status: 404 });
    }

    if (opportunity.leadId && opportunity.lead) {
      return NextResponse.json({ success: true, leadId: opportunity.lead.id, reused: true });
    }

    let existingLead: { id: string } | null = null;
    if (opportunity.email) {
      existingLead = await prisma.lead.findFirst({
        where: {
          companyId: user.companyId,
          email: opportunity.email,
          archived: false,
        },
      });
    }

    const leadData = {
      companyId: user.companyId,
      assignedToId: opportunity.userId || user.id,
      companyName: opportunity.companyName ?? null,
      name: opportunity.contactName ?? null,
      email: opportunity.email ?? null,
      website: opportunity.companyWebsite ?? null,
      phone: opportunity.phone ?? null,
      addressLine1: opportunity.addressLine1 ?? null,
      addressLine2: opportunity.addressLine2 ?? null,
      city: opportunity.city ?? null,
      state: opportunity.state ?? null,
      postalCode: opportunity.postalCode ?? null,
      country: opportunity.country ?? null,
      notes: opportunity.notes ?? null,
      source: opportunity.source || 'Converted From Opportunity',
      status: 'new',
    };

    const lead = existingLead
      ? await prisma.lead.update({
        where: { id: existingLead.id },
        data: leadData,
      })
      : await prisma.lead.create({
        data: leadData,
      });

    await prisma.searchOpportunity.update({
      where: { id: opportunity.id },
      data: {
        leadId: lead.id,
        lastSeenAt: new Date(),
      },
    });

    return NextResponse.json({ success: true, leadId: lead.id, reused: false });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to convert opportunity to lead';
    console.error('Convert opportunity to lead failed', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
