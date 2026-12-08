'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { ConfirmationModal } from '@/components/ui/ConfirmationModal';

type RecordOption = { id: string; name: string };
type SelectionContext = {
  records: RecordOption[]; selectedIds: Set<string>; pending: boolean;
  kind: 'clients' | 'leads'; error: string | null; openConfirm: () => void;
  toggle: (id: string, checked: boolean) => void; selectAll: (checked: boolean) => void;
};
const Selection = createContext<SelectionContext | null>(null);
const useSelection = () => {
  const value = useContext(Selection);
  if (!value) throw new Error('Bulk selection controls require BulkRecordSelection.');
  return value;
};

/** Shared desktop/mobile selection state for a server-rendered list. */
export function BulkRecordSelection({ records, kind, children }: { records: RecordOption[]; kind: 'clients' | 'leads'; children: ReactNode }) {
  const router = useRouter();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [pending, setPending] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const selected = records.filter((record) => selectedIds.has(record.id));
  const toggle = (id: string, checked: boolean) => setSelectedIds((previous) => {
    const next = new Set(previous);
    if (checked) next.add(id); else next.delete(id);
    return next;
  });
  const selectAll = (checked: boolean) => setSelectedIds(new Set(checked ? records.map((record) => record.id) : []));
  const handleDelete = async () => {
    if (pending || !selected.length) return;
    setPending(true); setError(null);
    try {
      const response = await fetch(`/api/${kind}/bulk-delete`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selected.map((record) => record.id), confirmation: 'DELETE_SELECTED' }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(payload?.error || `Failed to delete selected ${kind}.`);
      }
      setSelectedIds(new Set());
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : `Failed to delete selected ${kind}.`);
    } finally { setPending(false); }
  };
  const preview = selected.slice(0, 4).map((record) => record.name).join(', ');
  const warning = kind === 'clients'
    ? 'Their invoices, payment records, recurring schedules, and related client records will also be permanently deleted. Original leads are retained. External payments are not refunded.'
    : 'Converted clients and their invoices will be retained.';
  return <Selection.Provider value={{ records, selectedIds, pending, toggle, selectAll, kind, error, openConfirm: () => { setError(null); setShowConfirm(true); } }}>
    {children}
    <ConfirmationModal isOpen={showConfirm} onClose={() => setShowConfirm(false)} onConfirm={() => { void handleDelete(); }}
      title={`Permanently delete ${selected.length} ${kind}?`}
      message={`Delete ${preview}${selected.length > 4 ? ` and ${selected.length - 4} more` : ''}? ${warning} This cannot be undone.`}
      confirmText="Permanently delete selected" align="center" />
  </Selection.Provider>;
}

/** Select only the records in the current rendered list, across both layouts. */
export function BulkSelectAll() {
  const { records, selectedIds, pending, selectAll } = useSelection();
  const ref = useRef<HTMLInputElement>(null);
  const count = records.filter((record) => selectedIds.has(record.id)).length;
  useEffect(() => { if (ref.current) ref.current.indeterminate = count > 0 && count < records.length; }, [count, records.length]);
  return <input ref={ref} type="checkbox" aria-label="Select all shown records" disabled={pending || !records.length} checked={records.length > 0 && count === records.length} onChange={(event) => selectAll(event.target.checked)} className="h-4 w-4 rounded border-zinc-300 text-brand-primary-600" />;
}

export function BulkSelectRecord({ id, name }: { id: string; name: string }) {
  const { selectedIds, pending, toggle } = useSelection();
  return <input type="checkbox" aria-label={`Select ${name}`} disabled={pending} checked={selectedIds.has(id)} onChange={(event) => toggle(id, event.target.checked)} className="h-4 w-4 rounded border-zinc-300 text-brand-primary-600" />;
}

/** Bulk action bar sits below each page heading, above the current list. */
export function BulkSelectionToolbar() {
  const { records, selectedIds, pending, kind, error, openConfirm, selectAll } = useSelection();
  const selected = records.filter((record) => selectedIds.has(record.id));
  return <>
    {records.length > 0 && <div className="flex flex-wrap items-center gap-3 rounded-lg border border-zinc-200 bg-white p-3">
      <label className="inline-flex items-center gap-2 text-sm text-zinc-700"><BulkSelectAll />Select all shown</label>
      <span aria-live="polite" className="text-sm text-zinc-600">{selected.length} {selected.length === 1 ? kind.slice(0, -1) : kind} selected</span>
      {selected.length > 0 && <>
        <button type="button" disabled={pending} onClick={() => selectAll(false)} className="text-sm underline disabled:opacity-60">Clear selection</button>
        <button type="button" disabled={pending} onClick={openConfirm} className="ml-auto inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60">
          <Trash2 className="h-4 w-4" aria-hidden="true" />{pending ? 'Deleting...' : 'Delete selected'}
        </button>
      </>}
    </div>}
    {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
  </>;
}
