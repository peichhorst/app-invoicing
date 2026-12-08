import type { Prisma } from '@prisma/client';

type DeletionUser = { id: string; role: string; companyId?: string | null; company?: { id: string } | null };
type BillingScope = { userId: string } | { user: { companyId: string } };
type DeletionDb = Pick<Prisma.TransactionClient, 'invoice' | 'proposal' | 'recurringInvoice' | 'lead' | 'client'>;

/** Scope destructive bulk operations to a company or the caller's own records. */
export function invoiceDeletionScope(user: DeletionUser): BillingScope {
  const companyId = user.companyId ?? user.company?.id;
  if ((user.role === 'OWNER' || user.role === 'ADMIN') && companyId) return { user: { companyId } };
  return { userId: user.id };
}

/** Delete selected invoices and detach optional references, within the caller's transaction. */
export async function deleteInvoiceRecords(tx: DeletionDb, where: Prisma.InvoiceWhereInput) {
  const invoices = await tx.invoice.findMany({ where, select: { id: true, recurringParentId: true } });
  if (!invoices.length) return { deletedInvoices: 0, deletedSchedules: 0 };
  const ids = invoices.map((invoice) => invoice.id);
  const seriesIds = [...new Set(invoices.flatMap((invoice) => invoice.recurringParentId ? [invoice.recurringParentId] : []))];
  // Preserve other invoices/proposals while removing their links to deleted records.
  await tx.invoice.updateMany({ where: { parentInvoiceId: { in: ids } }, data: { parentInvoiceId: null } });
  await tx.proposal.updateMany({ where: { invoiceId: { in: ids } }, data: { invoiceId: null } });
  // Invoice items and payment records cascade in the database.
  const deleted = await tx.invoice.deleteMany({ where: { id: { in: ids } } });
  const schedules = seriesIds.length ? await tx.recurringInvoice.deleteMany({
    where: { id: { in: seriesIds }, invoices: { none: {} } },
  }) : { count: 0 };
  return { deletedInvoices: deleted.count, deletedSchedules: schedules.count };
}

/** Remove a client and its billing data atomically; preserve the original lead. */
export async function deleteClientRecords(tx: DeletionDb, clientId: string) {
  await tx.lead.updateMany({ where: { clientId }, data: { clientId: null } });
  const result = await deleteInvoiceRecords(tx, { clientId });
  await tx.recurringInvoice.deleteMany({ where: { clientId } });
  await tx.client.delete({ where: { id: clientId } });
  return result;
}

/** Remove selected clients in one batch, including billing, while preserving source leads. */
export async function deleteClientsRecords(tx: DeletionDb, clientIds: string[]) {
  const clientId = { in: clientIds };
  await tx.lead.updateMany({ where: { clientId }, data: { clientId: null } });
  const result = await deleteInvoiceRecords(tx, { clientId });
  const schedules = await tx.recurringInvoice.deleteMany({ where: { clientId } });
  const deleted = await tx.client.deleteMany({ where: { id: { in: clientIds } } });
  return { ...result, deletedSchedules: result.deletedSchedules + schedules.count, deletedClients: deleted.count };
}
