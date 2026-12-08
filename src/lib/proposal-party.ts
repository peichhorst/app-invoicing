type PartyEntity = {
  id?: string | null;
  contactName?: string | null;
  name?: string | null;
  companyName?: string | null;
  email?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  country?: string | null;
} | null | undefined;

export type ProposalParty = {
  id: string | null;
  kind: 'client' | 'lead' | 'unknown';
  contactName: string | null;
  companyName: string | null;
  email: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  displayName: string;
  greetingName: string;
};

export function resolveProposalParty(subject: { client?: PartyEntity; lead?: PartyEntity } | null | undefined): ProposalParty {
  const client = subject?.client;
  const lead = subject?.lead;
  const entity = client ?? lead ?? null;
  const kind: ProposalParty['kind'] = client ? 'client' : lead ? 'lead' : 'unknown';
  const contactName = entity?.contactName?.trim() || entity?.name?.trim() || null;
  const companyName = entity?.companyName?.trim() || null;
  const email = entity?.email?.trim() || null;
  const displayName = companyName || contactName || email || 'Unknown recipient';
  const greetingName = contactName?.split(' ')[0] || companyName || 'there';

  return {
    id: entity?.id ?? null,
    kind,
    contactName,
    companyName,
    email,
    addressLine1: entity?.addressLine1?.trim() || null,
    addressLine2: entity?.addressLine2?.trim() || null,
    city: entity?.city?.trim() || null,
    state: entity?.state?.trim() || null,
    postalCode: entity?.postalCode?.trim() || null,
    country: entity?.country?.trim() || null,
    displayName,
    greetingName,
  };
}

export function buildProposalPartyAddress(party: ProposalParty) {
  return [
    party.addressLine1,
    party.addressLine2,
    [party.city, party.state, party.postalCode].filter(Boolean).join(', '),
    party.country,
  ]
    .filter(Boolean)
    .join('\n');
}
