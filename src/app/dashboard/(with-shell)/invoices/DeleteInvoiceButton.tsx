'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { ConfirmationModal } from '@/components/ui/ConfirmationModal';

type Props = {
  invoiceId: string;
  returnToList?: boolean;
};

export function DeleteInvoiceButton({ invoiceId, returnToList = false }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showConfirm, setShowConfirm] = useState(false);

  const handleDelete = () => {
    startTransition(async () => {
      try {
        const res = await fetch(`/api/invoices/${encodeURIComponent(invoiceId)}`, { method: 'DELETE' });
        if (!res.ok) {
          const payload = await res.json().catch(() => null);
          throw new Error(payload?.error || 'Failed to delete invoice.');
        }
        if (returnToList) router.replace('/dashboard/invoices');
        router.refresh();
      } catch (error) {
        alert(error instanceof Error ? error.message : 'Failed to delete invoice.');
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setShowConfirm(true)}
        disabled={isPending}
        className="inline-flex min-h-9 items-center justify-center gap-1.5 px-2.5 py-1.5 text-sm font-medium rounded-lg border border-red-200 bg-white text-red-600 shadow-sm transition hover:bg-red-50 cursor-pointer disabled:opacity-60"
        title="Permanently delete invoice"
      >
        <Trash2 className="h-4 w-4" aria-hidden="true" />
        <span>Delete invoice</span>
      </button>
      <ConfirmationModal
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleDelete}
        title="Permanently delete invoice?"
        message="Permanently delete this invoice and its payment records? This cannot be undone and does not refund external payments. If this is the last invoice in a recurring series, its recurring schedule is also deleted."
        confirmText="Permanently delete"
        cancelText="Cancel"
        align="center"
      />
    </>
  );
}
