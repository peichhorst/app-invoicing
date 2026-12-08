import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { clientVisibilityWhere } from '@/lib/client-scope';
import { deleteClientsRecords } from '@/services/permanent-deletion';

const payloadSchema = z.object({
  ids: z.array(z.string().trim().min(1).max(200)).min(1).max(10000),
  confirmation: z.literal('DELETE_SELECTED'),
});
class UnavailableSelection extends Error {}

/** Authorize every selected record before deleting any, in one transaction. */
export function createBulkRecordDeleteHandler(kind: 'clients' | 'leads') {
  return async function POST(request: Request) {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (!(user.companyId ?? user.company?.id)) return NextResponse.json({ error: 'Company access is required.' }, { status: 403 });
    const parsed = payloadSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: 'Select records and confirm permanent deletion (up to 10,000 records).' }, { status: 400 });
    const ids = [...new Set(parsed.data.ids)];
    const scope = clientVisibilityWhere(user);
    try {
      const result = await prisma.$transaction(async (tx) => {
        if (kind === 'clients') {
          const clients = await tx.client.findMany({ where: { ...scope, id: { in: ids }, isLead: false }, select: { id: true } });
          if (clients.length !== ids.length) throw new UnavailableSelection();
          return await deleteClientsRecords(tx, ids);
        }
        const leads = await tx.lead.findMany({ where: { ...scope, id: { in: ids } }, select: { id: true } });
        if (leads.length !== ids.length) throw new UnavailableSelection();
        const deleted = await tx.lead.deleteMany({ where: { ...scope, id: { in: ids } } });
        return { deletedLeads: deleted.count };
      });
      return NextResponse.json({ ok: true, ...result });
    } catch (error) {
      if (error instanceof UnavailableSelection) return NextResponse.json({ error: 'Some selected records are unavailable or no longer accessible. Refresh the list and try again. Nothing was deleted.' }, { status: 404 });
      console.error(`Bulk ${kind} deletion failed:`, error);
      return NextResponse.json({ error: `Failed to delete selected ${kind}. No changes were saved.` }, { status: 500 });
    }
  };
}
