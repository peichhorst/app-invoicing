import { getCurrentUser } from '@/lib/auth';

export async function requireListingsUser() {
  return getCurrentUser();
}

export function getListingScope(user: {
  id: string;
  role?: string | null;
  companyId?: string | null;
  company?: { id?: string | null } | null;
}) {
  const companyId = user.companyId ?? user.company?.id ?? null;
  const canSeeCompany =
    (user.role === 'OWNER' || user.role === 'ADMIN' || user.role === 'SUPERADMIN') &&
    Boolean(companyId);

  return {
    companyId,
    canSeeCompany,
    where: canSeeCompany ? { companyId: companyId ?? undefined } : { userId: user.id },
  };
}

type ListingSlugClient = {
  listing: {
    findFirst: (args: {
      where: {
        slug: string;
        NOT?: { id: string };
      };
      select: { id: true };
    }) => Promise<{ id: string } | null>;
  };
};

export async function generateUniqueListingSlug(
  prisma: ListingSlugClient,
  baseSlug: string,
  excludeId?: string,
) {
  let candidate = baseSlug;
  let counter = 1;
  while (true) {
    const existing = await prisma.listing.findFirst({
      where: {
        slug: candidate,
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
      select: { id: true },
    });
    if (!existing) return candidate;
    counter += 1;
    candidate = `${baseSlug}-${counter}`;
  }
}
