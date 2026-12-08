import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { resolveProposalParty } from '@/lib/proposal-party';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!id) {
    return NextResponse.json({ error: 'Missing proposal id' }, { status: 400 });
  }

  const body = await request.json().catch(() => ({}));
  const signatureDataUrl =
    typeof body.signatureDataUrl === 'string' && body.signatureDataUrl.trim()
      ? body.signatureDataUrl.trim()
      : null;
  const signerName = typeof body.name === 'string' ? body.name.trim() : '';

  if (!signatureDataUrl) {
    return NextResponse.json({ error: 'Signature is required' }, { status: 400 });
  }

  const proposal = await prisma.proposal.findUnique({
    where: { id },
    include: {
      client: true,
      lead: true,
      user: { include: { company: true } },
    },
  });

  if (!proposal) {
    return NextResponse.json({ error: 'Proposal not found' }, { status: 404 });
  }

  if (!['SENT', 'VIEWED'].includes(proposal.status)) {
    return NextResponse.json(
      { error: 'Proposal must be in SENT or VIEWED status to sign' },
      { status: 400 }
    );
  }

  const updated = await prisma.proposal.update({
    where: { id },
    data: {
      status: 'SIGNED',
      signedAt: new Date(),
      signedById: proposal.clientId ?? proposal.leadId,
      signatureUrl: signatureDataUrl,
    },
    include: {
      client: true,
      lead: true,
      user: { include: { company: true } },
    },
  });

  const proposalParty = resolveProposalParty(updated);

  // Use the improved email function that includes PDF URL if available
  await import('@/lib/email').then(({ sendProposalSignedNotification }) => {
    sendProposalSignedNotification(updated, updated.client ?? updated.lead, updated.user).catch((error) => {
      console.error('Failed to notify about signed proposal', error);
    });
  }).catch((error) => {
    console.error('Failed to import email function', error);
  });

  return NextResponse.json({
    status: updated.status,
    signedOn: updated.signedAt?.toISOString(),
    signedBy: proposalParty.displayName || signerName,
  });
}
