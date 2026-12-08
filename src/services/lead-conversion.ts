type LeadLike = {
  id: string;
  companyId: string;
  assignedToId: string | null;
  name: string | null;
  email: string | null;
  phone: string | null;
  companyName: string | null;
  notes: string | null;
  source: string | null;
  status: string;
  clientId: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
};

type TxClient = {
  lead: {
    findUnique: (args: any) => Promise<LeadLike | null>;
    update: (args: any) => Promise<unknown>;
  };
  client: {
    findUnique: (args: any) => Promise<any | null>;
    create: (args: any) => Promise<any>;
  };
};

/**
 * Ensure a lead has a corresponding client record and preserve the lead for reporting/provenance.
 */
export async function ensureLeadClient(tx: TxClient, leadId: string) {
  const lead = await tx.lead.findUnique({
    where: { id: leadId },
    select: {
      id: true,
      companyId: true,
      assignedToId: true,
      name: true,
      email: true,
      phone: true,
      companyName: true,
      notes: true,
      source: true,
      status: true,
      clientId: true,
      addressLine1: true,
      addressLine2: true,
      city: true,
      state: true,
      postalCode: true,
      country: true,
    },
  });

  if (!lead) {
    throw new Error('Lead not found');
  }

  if (lead.clientId) {
    const existingClient = await tx.client.findUnique({
      where: { id: lead.clientId },
    });

    if (!existingClient) {
      throw new Error('Lead is linked to a missing client record');
    }

    await markLeadConverted(tx, lead);
    return existingClient;
  }

  const client = await tx.client.create({
    data: {
      companyId: lead.companyId,
      assignedToId: lead.assignedToId,
      contactName: lead.name,
      email: lead.email,
      phone: lead.phone,
      companyName: lead.companyName,
      notes: lead.notes,
      addressLine1: lead.addressLine1,
      addressLine2: lead.addressLine2,
      city: lead.city,
      state: lead.state,
      postalCode: lead.postalCode,
      country: lead.country,
      isLead: false,
      source: lead.source || 'Converted From Lead',
      convertedFromLead: true,
      status: 'Converted From Lead',
    },
  });

  await tx.lead.update({
    where: { id: lead.id },
    data: {
      clientId: client.id,
      status: 'won',
    },
  });

  return client;
}

async function markLeadConverted(tx: TxClient, lead: LeadLike) {
  await tx.lead.update({
    where: { id: lead.id },
    data: {
      status: lead.status === 'won' ? lead.status : 'won',
    },
  });
}
