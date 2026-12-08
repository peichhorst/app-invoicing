import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { resolveAppBaseUrl } from '@/lib/app-url';
import { ensureLeadClient } from '@/services/lead-conversion';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || !user.companyId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    // Get the lead
    const lead = await prisma.lead.findUnique({
      where: { id },
    });

    if (!lead) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
    }

    if (lead.companyId !== user.companyId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const client = await prisma.$transaction((tx) => ensureLeadClient(tx, lead.id));

    // If redirect is requested, redirect to the new client's page
    const formData = await req.formData().catch(() => null);
    if (formData && formData.get('redirect') === '1') {
      const baseUrl = req.nextUrl.origin || resolveAppBaseUrl();
      return NextResponse.redirect(`${baseUrl}/dashboard/clients/${client.id}`);
    }

    return NextResponse.json({
      success: true,
      clientId: client.id,
      reused: Boolean(lead.clientId),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to convert lead to client';
    console.error('Error converting lead to client:', error);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
