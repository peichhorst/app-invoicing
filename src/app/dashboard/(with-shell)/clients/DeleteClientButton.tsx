"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash } from "lucide-react";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";

type Props = {
  clientId: string;
  clientName: string;
};

export default function DeleteClientButton({ clientId, clientName }: Props) {
  const [showConfirm, setShowConfirm] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleDelete = () => {
    startTransition(async () => {
      try {
        const res = await fetch(`/api/clients/${encodeURIComponent(clientId)}`, { method: "DELETE" });
        if (!res.ok) {
          const payload = await res.json().catch(() => null);
          throw new Error(payload?.error || 'Failed to delete client.');
        }
        router.refresh();
      } catch (error) {
        alert(error instanceof Error ? error.message : 'Failed to delete client.');
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setShowConfirm(true)}
        disabled={isPending}
        className="inline-flex items-center justify-center rounded-lg border border-red-200 px-3 py-1.5 text-sm font-semibold text-red-600 shadow-sm transition hover:bg-red-50 cursor-pointer disabled:opacity-60"
        title="Permanently delete client and invoices"
      >
        <Trash className="h-4 w-4" aria-hidden="true" />
        <span className="sr-only">Delete</span>
      </button>
      <ConfirmationModal
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleDelete}
        title="Delete client?"
        message={`Permanently delete ${clientName} and all their invoices, payment records, recurring schedules, and related client records? This cannot be undone. The original lead is retained. External payment transactions are not refunded.`}
        confirmText="Permanently delete"
        cancelText="Cancel"
        align="center"
      />
    </>
  );
}
