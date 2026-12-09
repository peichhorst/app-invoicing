import { InvoiceStatus } from '@prisma/client';
import prisma from '@/lib/prisma';
import { clientVisibilityWhere } from '@/lib/client-scope';
import { invoiceVisibilityWhere } from '@/lib/invoice-scope';

type Viewer = Parameters<typeof clientVisibilityWhere>[0];

/** Count leads, clients and invoices using the same visibility rules as their default lists. */
export async function getDashboardRecordCounts(user: Viewer, companyId: string) {
  const activeRecords = { ...clientVisibilityWhere(user), archived: false };
  const [leadsCount, clientsCount, teamCount, proposalsCount, contractsCount, invoicesCount, recurringCount] = await Promise.all([
    prisma.lead.count({ where: activeRecords }),
    prisma.client.count({ where: { ...activeRecords, isLead: false } }),
    prisma.user.count({ where: { companyId } }),
    prisma.proposal.count({ where: { user: { companyId } } }),
    prisma.contract.count({ where: { client: { companyId } } }),
    prisma.invoice.count({ where: { ...invoiceVisibilityWhere(user), status: { not: InvoiceStatus.VOID } } }),
    prisma.recurringInvoice.count({ where: { client: { companyId } } }),
  ]);
  return { leadsCount, clientsCount, teamCount, proposalsCount, contractsCount, invoicesCount, recurringCount };
}
