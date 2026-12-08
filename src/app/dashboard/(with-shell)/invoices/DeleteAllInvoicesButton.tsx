'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { ConfirmationModal } from '@/components/ui/ConfirmationModal';

export function DeleteAllInvoicesButton({ scopeLabel }: { scopeLabel: string }) {
  const router = useRouter();
  const [showConfirm, setShowConfirm] = useState(false);
  const [isPending, startTransition] = useTransition();
  const handleDelete = () => startTransition(async () => {
    try {
      const response = await fetch('/api/invoices', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmation: 'DELETE_ALL_INVOICES' }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(payload?.error || 'Failed to delete invoices.');
      }
      router.refresh();
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to delete invoices.');
    }
  });
  return <>
    <button type="button" disabled={isPending} onClick={() => setShowConfirm(true)} className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-3 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60">
      <Trash2 className="h-4 w-4" aria-hidden="true" />{isPending ? 'Deleting...' : 'Delete all invoices'}
    </button>
    <ConfirmationModal isOpen={showConfirm} onClose={() => setShowConfirm(false)} onConfirm={handleDelete}
      title="Permanently delete all invoices?"
      message={`Delete every invoice, payment record, and recurring schedule for ${scopeLabel}, including paid and voided invoices? Current list filters do not limit this action. Clients are retained. This cannot be undone and does not refund external payments.`}
      confirmText="Permanently delete all" align="center" />
  </>;
}
