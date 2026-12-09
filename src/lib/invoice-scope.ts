import type { Prisma } from '@prisma/client';

/** Scope workspace invoice views to the company for owners/admins and to the signed-in seller otherwise. */
export function invoiceVisibilityWhere(user: {
  id: string;
  role: string;
  companyId?: string | null;
  company?: { id: string } | null;
}): Prisma.InvoiceWhereInput {
  const companyId = user.companyId ?? user.company?.id;
  if (companyId && (user.role === 'OWNER' || user.role === 'ADMIN')) {
    return { user: { companyId } };
  }
  return { userId: user.id };
}
