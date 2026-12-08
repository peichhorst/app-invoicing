'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { paidDateInputValue, paidDateInputToIso } from '@/lib/paid-date';

type InvoicePaidDateEditorProps = {
  invoiceId: string;
  editable: boolean;
  initialPaidAt?: string | null;
};

const formatDisplayValue = (iso?: string | null) => {
  if (!iso) return 'Not paid yet';
  return new Date(iso).toLocaleDateString();
};

export default function InvoicePaidDateEditor({
  invoiceId,
  editable,
  initialPaidAt,
}: InvoicePaidDateEditorProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [paidAt, setPaidAt] = useState<string | null>(initialPaidAt ?? null);
  const [editing, setEditing] = useState(false);
  const [inputValue, setInputValue] = useState(paidDateInputValue(initialPaidAt));
  const [saving, setSaving] = useState(false);

  const startEditing = () => {
    setError(null);
    setInputValue(paidDateInputValue(paidAt) || paidDateInputValue(new Date().toISOString()));
    setEditing(true);
  };

  const handleSave = async () => {
    if (!inputValue) return;
    setSaving(true);
    setError(null);
    try {
      const payload = {
        paidAt: paidDateInputToIso(inputValue),
      };
      const response = await fetch(`/api/invoices/${invoiceId}/paid-date`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(payload?.error || 'Unable to update paid date.');
      }
      const result = await response.json();
      setPaidAt(result.paidAt);
      setEditing(false);
      router.refresh();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to update paid date.');
    } finally {
      setSaving(false);
    }
  };

  const displayDate = editable ? paidAt : initialPaidAt;
  return (
    <div className="flex flex-col items-start gap-1">
      {editable && editing ? (
        <div className="flex flex-wrap items-center gap-1">
          <input
            type="date"
            aria-label="Paid date"
            className="rounded border border-zinc-200 px-2 py-1 text-xs text-zinc-700"
            value={inputValue}
            onChange={(event) => setInputValue(event.target.value)}
          />
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !inputValue}
            className="rounded bg-brand-primary-600 px-2 py-1 text-xs font-semibold text-white transition hover:bg-brand-primary-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => setEditing(false)}
            disabled={saving}
            className="rounded border border-zinc-200 px-2 py-1 text-xs font-semibold text-zinc-600 transition hover:border-zinc-300"
          >
            Cancel
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2 text-sm text-zinc-700">
          <span className="text-xs font-semibold text-zinc-900">{displayDate ? `Paid on ${formatDisplayValue(displayDate)}` : 'Paid date not set'}</span>
          {editable && <button
            type="button"
            onClick={startEditing}
            className="text-xs font-semibold text-brand-primary-600 hover:text-brand-primary-700"
          >
            Change date
          </button>}
        </div>
      )}
      {editable && error && <p role="alert" className="text-xs text-rose-600">{error}</p>}
    </div>
  );
}
