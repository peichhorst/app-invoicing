import Link from 'next/link';
import { InvoiceStatus } from '@prisma/client';
import { ArrowUpRight, FileText, Pencil } from 'lucide-react';
import { ResendButton } from '@/components/ResendButton';
import { hasInvoiceBeenSent } from '@/lib/invoice-status';
import { DeleteInvoiceButton } from './DeleteInvoiceButton';
import { MarkInvoicePaidButton } from './MarkInvoicePaidButton';
import { MarkInvoiceRefundedButton } from './MarkInvoiceRefundedButton';
import { RefundInvoiceButton } from './RefundInvoiceButton';
import { UnvoidInvoiceButton } from './UnvoidInvoiceButton';

type Props = {
  invoice: {
    id: string;
    invoiceNumber: string | null;
    status: InvoiceStatus;
    sentCount: number | null;
    manuallySentAt?: Date | null;
    shortCode: string | null;
    client?: { companyName: string | null; contactName: string | null; email?: string | null } | null;
  };
  paymentProvider?: string;
};

const actionLink = 'inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-brand-primary-200 bg-white px-2.5 py-1.5 text-sm font-medium text-brand-primary-700 shadow-sm hover:border-brand-primary-300 hover:bg-brand-primary-50';

/** Render the same invoice actions in the desktop table and mobile cards. */
export function InvoiceRowActions({ invoice, paymentProvider }: Props) {
  const invoiceHref = '/dashboard/invoices/' + invoice.id;
  const isVoided = invoice.status === InvoiceStatus.VOID;
  const canIssueRefund = invoice.status === InvoiceStatus.PAID || invoice.status === InvoiceStatus.PARTIALLY_REFUNDED;

  return (
    <div className="space-y-2 text-left">
      <div className="flex flex-wrap items-center gap-2">
        {isVoided ? (
          <UnvoidInvoiceButton invoiceId={invoice.id} variant="button" />
        ) : (
          <>
            <Link href={'/dashboard/invoices/new?edit=' + invoice.id} className={actionLink}>
              <Pencil className="h-4 w-4" aria-hidden="true" />
              Edit
            </Link>
            <ResendButton
              invoiceId={invoice.id}
              hasBeenSent={hasInvoiceBeenSent(invoice.sentCount)}
              canEmail={Boolean(invoice.client?.email?.trim())}
              canMarkManually={!invoice.manuallySentAt}
            />
          </>
        )}
      </div>
      <details>
        <summary className="w-fit cursor-pointer text-xs font-medium text-zinc-600 hover:text-zinc-900">
          More actions
        </summary>
        <div className="mt-2 flex flex-col items-start gap-2">
          {!isVoided && (
            <>
              <Link href={invoiceHref + '/pdf'} target="_blank" rel="noopener noreferrer" className={actionLink}>
                <FileText className="h-4 w-4" aria-hidden="true" />
                Download PDF
              </Link>
              {invoice.shortCode && (
                <Link href={'/p/' + invoice.shortCode} target="_blank" rel="noopener noreferrer" className={actionLink}>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  Public invoice
                </Link>
              )}
              <MarkInvoicePaidButton
                invoiceId={invoice.id}
                invoiceNumber={invoice.invoiceNumber || undefined}
                clientName={invoice.client?.companyName || invoice.client?.contactName || undefined}
                status={invoice.status}
                variant="button"
              />
              {canIssueRefund && paymentProvider === 'stripe' && <RefundInvoiceButton invoiceId={invoice.id} />}
              {canIssueRefund && paymentProvider === 'manual' && (
                <MarkInvoiceRefundedButton invoiceId={invoice.id} status={invoice.status} variant="button" />
              )}
            </>
          )}
          <DeleteInvoiceButton invoiceId={invoice.id} />
        </div>
      </details>
    </div>
  );
}
