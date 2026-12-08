import prisma from '@/lib/prisma';
import { asInvoiceFeeMode, invoiceFeeChoiceSchema, resolveInvoiceFeeChoice, type InvoiceFeeMode } from '@/lib/invoice-fees';

/** Resolve a new invoice's default from its actual owner's workspace, then freeze that value. */
export async function snapshotInvoiceFeeMode(userId: string, choice: unknown, existing?: unknown): Promise<InvoiceFeeMode> {
  const parsed = invoiceFeeChoiceSchema.parse(choice);
  const explicit = asInvoiceFeeMode(parsed);
  if (explicit) return explicit;
  if (parsed == null && asInvoiceFeeMode(existing)) return asInvoiceFeeMode(existing)!;
  const owner = await prisma.user.findUnique({ where: { id: userId }, select: { company: { select: { stripeFeeResponsibility: true } } } });
  return resolveInvoiceFeeChoice(parsed, owner?.company?.stripeFeeResponsibility, existing);
}
