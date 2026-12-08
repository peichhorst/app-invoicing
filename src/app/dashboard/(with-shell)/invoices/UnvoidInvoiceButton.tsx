'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { RotateCcw } from 'lucide-react';
import { ConfirmationModal } from '@/components/ui/ConfirmationModal';

type Props = {
  invoiceId: string;
  variant?: 'button' | 'icon';
};

export function UnvoidInvoiceButton({ invoiceId, variant = 'button' }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showConfirm, setShowConfirm] = useState(false);

  const handleUnvoid = () => {
    startTransition(async () => {
      const res = await fetch(`/api/invoices/${invoiceId}/unvoid`, { method: 'POST' });
      if (res.ok) {
        router.refresh();
      } else {
        alert('Failed to unvoid invoice.');
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setShowConfirm(true)}
        disabled={isPending}
        className={
          variant === 'icon'
            ? 'inline-flex items-center justify-center rounded-lg border border-emerald-200 bg-white p-2 text-emerald-700 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50 disabled:opacity-60'
            : 'inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700 shadow-sm transition hover:border-emerald-400 hover:bg-emerald-100 disabled:opacity-60'
        }
        title="Unvoid invoice"
      >
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        {variant === 'button' && <span>Unvoid</span>}
      </button>
      <ConfirmationModal
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleUnvoid}
        title="Unvoid invoice?"
        message="This will move the invoice back to OPEN so it is active again."
        confirmText="Unvoid"
        cancelText="Cancel"
        align="center"
      />
    </>
  );
}
