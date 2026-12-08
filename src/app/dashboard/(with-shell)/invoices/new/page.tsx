import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import CreateInvoiceEditorClient from './CreateInvoiceEditorClient';
import type { DocumentEditorConfig } from '@/components/invoicing/DocumentEditor';

type PageProps = {
  searchParams?: Promise<{ edit?: string | string[]; clientId?: string | string[] }>;
};

const firstQueryValue = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value) ?? null;

function formatDateInputValue(value?: Date | string | null): string {
  if (!value) return '';
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? '' : parsed.toISOString().slice(0, 10);
  }
  return Number.isNaN(value.getTime()) ? '' : value.toISOString().slice(0, 10);
}

function isMissingRecurringFeeColumnError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const maybeCode = (error as { code?: unknown }).code;
  if (maybeCode === 'P2022') return true;
  const message = error instanceof Error ? error.message : String(error);
  return message.includes('stripeFeeResponsibility');
}

export default async function CreateInvoicePage({ searchParams }: PageProps) {
  const params = await searchParams;
  const editId = firstQueryValue(params?.edit);
  const preselectedClientId = firstQueryValue(params?.clientId)?.trim() || '';

  let initialValues: DocumentEditorConfig['initialValues'] | undefined;
  let invoiceError: string | null = null;

  if (editId) {
    const user = await getCurrentUser();
    if (!user) {
      invoiceError = 'Unauthorized';
    } else {
      const companyId = user.companyId ?? user.company?.id ?? null;
      const isSuperAdmin = user.role === 'SUPERADMIN';
      const isOwnerOrAdmin = user.role === 'OWNER' || user.role === 'ADMIN';

      const invoiceWhere = isSuperAdmin
        ? { id: editId }
        : isOwnerOrAdmin && companyId
        ? { id: editId, user: { companyId } }
        : { id: editId, userId: user.id };

      let invoice: any = null;
      try {
        invoice = await prisma.invoice.findFirst({
          where: invoiceWhere,
          include: {
            items: true,
            recurringParent: { select: { stripeFeeResponsibility: true } },
          },
        });
      } catch (error) {
        if (!isMissingRecurringFeeColumnError(error)) {
          throw error;
        }
        invoice = await prisma.invoice.findFirst({
          where: invoiceWhere,
          include: {
            items: true,
          },
        });
      }

      if (!invoice) {
        invoiceError = 'Invoice not found';
      } else {
        initialValues = {
          invoiceNumber: invoice.invoiceNumber ?? '',
          clientId: invoice.clientId ?? '',
          title: invoice.title ?? '',
          issueDate: formatDateInputValue(invoice.issueDate),
          dueDate: formatDateInputValue(invoice.dueDate),
          notes: invoice.notes ?? '',
          recurringEnabled: Boolean(invoice.recurring),
          recurringInterval: invoice.recurringInterval ?? 'month',
          recurringDayOfMonth: invoice.recurringDayOfMonth ?? undefined,
          recurringDayOfWeek: invoice.recurringDayOfWeek ?? undefined,
          stripeFeeResponsibility: invoice.stripeFeeResponsibility ?? invoice.recurringParent?.stripeFeeResponsibility ?? 'default',
          recurringFeeResponsibility:
            invoice.recurringParent?.stripeFeeResponsibility === 'client_pays'
              ? 'client_pays'
              : 'business_absorbs',
          items:
            Array.isArray(invoice.items) && invoice.items.length > 0
              ? invoice.items.map((item) => ({
                  productId: item.productId ?? null,
                  description: item.description || item.name || '',
                  quantity: Number(item.quantity ?? 1) || 1,
                  unitPrice: Number(item.unitPrice ?? 0) || 0,
                  taxRate: Number(item.taxRate ?? 0) || 0,
                  taxEnabled: Number(item.taxRate ?? 0) > 0,
                }))
              : undefined,
        };
      }
    }
  }

  return (
    <CreateInvoiceEditorClient
      editId={editId}
      preselectedClientId={preselectedClientId}
      initialValues={initialValues}
      invoiceError={invoiceError}
    />
  );
}
