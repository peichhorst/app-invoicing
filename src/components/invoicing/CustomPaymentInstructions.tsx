'use client';

import { useId } from 'react';

/** Optional payment copy shared by the public generator and workspace payment settings. */
export default function CustomPaymentInstructions({ enabled, value, onEnabledChange, onChange, disabled = false }: {
  enabled: boolean;
  value: string;
  onEnabledChange: (enabled: boolean) => void;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <fieldset disabled={disabled} className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 disabled:opacity-60">
      <label className="flex items-center gap-2 text-sm font-semibold text-zinc-800">
        <input type="checkbox" name="customPaymentInstructionsEnabled" value="on" checked={enabled} onChange={event => onEnabledChange(event.target.checked)}
          aria-expanded={enabled} aria-controls={`${id}-instructions`} className="h-4 w-4 rounded border-zinc-300 text-blue-700" />
        Custom payment instructions
      </label>
      {enabled && (
        <div>
        <label className="block text-sm font-medium text-zinc-800" htmlFor={`${id}-instructions`}>
          Payment instructions
        </label>
          <textarea id={`${id}-instructions`} aria-describedby={`${id}-help`} name="customPaymentInstructions" required maxLength={1000} rows={4}
            value={value} onChange={event => onChange(event.target.value)}
            placeholder="e.g. Pay by bank transfer using your invoice number as the reference."
            className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-base text-zinc-900 placeholder:text-zinc-400" />
        <p id={`${id}-help`} className="mt-1 text-xs text-zinc-500">Shown to clients on invoices. Up to 1,000 characters.</p>
        </div>
      )}
    </fieldset>
  );
}
