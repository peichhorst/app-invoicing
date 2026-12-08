import crypto from 'crypto';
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
      include: { lead: true, client: true },
    });

    if (!opportunity) {
      return NextResponse.json({ error: 'Opportunity not found' }, { status: 404 });
    }

    if (opportunity.clientId && opportunity.client) {
      return NextResponse.json({ success: true, clientId: opportunity.client.id, reused: true });
    }

    if (!opportunity.email?.trim() || !(opportunity.contactName?.trim() || opportunity.companyName?.trim())) {
      return NextResponse.json(
        { error: 'Client conversion requires at least an email and a contact or company name. Update the opportunity first.' },
        { status: 400 }
      );
    }

    let client = opportunity.email
      ? await prisma.client.findFirst({
          where: {
            companyId: user.companyId,
            email: opportunity.email,
            archived: false,
          },
        })
      : null;

    if (!client && opportunity.leadId && opportunity.lead) {
      client = await prisma.client.create({
        data: {
          companyId: opportunity.lead.companyId,
          assignedToId: opportunity.lead.assignedToId,
          contactName: opportunity.lead.name || opportunity.contactName || opportunity.companyName,
          email: opportunity.lead.email || opportunity.email,
          phone: opportunity.lead.phone || opportunity.phone,
          companyName: opportunity.lead.companyName || opportunity.companyName,
          addressLine1: opportunity.lead.addressLine1,
          addressLine2: opportunity.lead.addressLine2,
          city: opportunity.lead.city,
          state: opportunity.lead.state,
          postalCode: opportunity.lead.postalCode,
          country: opportunity.lead.country || opportunity.country || 'USA',
          notes: opportunity.lead.notes || opportunity.notes,
          isLead: false,
          source: opportunity.lead.source || 'Converted From Opportunity',
          convertedFromLead: true,
          status: 'Converted From Lead',
        },
      });

      await prisma.lead.delete({
        where: { id: opportunity.lead.id },
      });
    }

    if (!client) {
      client = await prisma.client.create({
        data: {
          companyId: user.companyId,
          assignedToId: opportunity.userId || user.id,
          companyName: opportunity.companyName?.trim() || null,
          contactName: opportunity.contactName?.trim() || opportunity.companyName?.trim() || null,
          email: opportunity.email?.trim() || null,
          phone: opportunity.phone?.trim() || null,
          addressLine1: opportunity.addressLine1?.trim() || null,
          addressLine2: opportunity.addressLine2?.trim() || null,
          city: opportunity.city?.trim() || null,
          state: opportunity.state?.trim() || null,
          postalCode: opportunity.postalCode?.trim() || null,
          country: opportunity.country?.trim() || 'USA',
          notes: opportunity.notes?.trim() || null,
          isLead: false,
          source: 'Converted From Opportunity',
          status: 'Converted From Opportunity',
        },
      });
    }

    try {
      await prisma.clientPortalUser.upsert({
        where: { clientId: client.id },
        update: { email: client.email ?? undefined },
        create: {
          clientId: client.id,
          email: client.email,
          portalToken: crypto.randomBytes(24).toString('hex'),
        },
      });
    } catch (portalError) {
      console.error('Failed to create client portal user for converted opportunity client', portalError);
    }

    await prisma.searchOpportunity.update({
      where: { id: opportunity.id },
      data: {
        clientId: client.id,
        leadId: null,
        lastSeenAt: new Date(),
      },
    });

    return NextResponse.json({ success: true, clientId: client.id, reused: Boolean(opportunity.clientId || client) });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to convert opportunity to client';
    console.error('Convert opportunity to client failed', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
