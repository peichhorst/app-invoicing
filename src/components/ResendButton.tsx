'use client';

import { useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, LoaderCircle, Mail } from 'lucide-react';

type SendMode = 'original' | 'reminder' | 'manual';

type Props = {
  invoiceId: string;
  hasBeenSent: boolean;
  canEmail: boolean;
  canMarkManually: boolean;
  showClientLabel?: boolean;
};

const optionClass = 'rounded-lg border border-zinc-200 bg-white px-4 py-3 text-left text-sm font-semibold text-zinc-800 transition hover:border-zinc-300 hover:bg-zinc-50 disabled:opacity-60';

export function ResendButton({ invoiceId, hasBeenSent, canEmail, canMarkManually, showClientLabel = false }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const [activeMode, setActiveMode] = useState<SendMode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const router = useRouter();

  const sending = activeMode !== null;
  const actionLabel = hasBeenSent ? 'Resend' : 'Send';
  const buttonTitle = hasBeenSent ? 'Resend invoice' : 'Send invoice';
  const pendingLabel = activeMode === 'manual' ? 'Marking as sent\u2026' : 'Sending\u2026';
  const label = sending ? pendingLabel : success ?? (showClientLabel ? actionLabel + ' to Client' : actionLabel);

  async function submit(mode: SendMode) {
    if (sending) return;
    setActiveMode(mode);
    setError(null);
    setSuccess(null);
    try {
      const response = await fetch('/api/invoices/' + encodeURIComponent(invoiceId) + '/resend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        setError(payload?.error || 'Unable to update invoice delivery. Try again.');
        return;
      }
      dialog.current?.close();
      setSuccess(mode === 'manual' ? 'Sent manually' : 'Sent');
      router.refresh();
      setTimeout(() => setSuccess(null), 2500);
    } catch {
      setError('Unable to update invoice delivery. Try again.');
    } finally {
      setActiveMode(null);
    }
  }

  if (!canEmail && !canMarkManually) return null;

  return (
    <div className="relative flex items-center justify-center">
      <button
        type="button"
        onClick={() => { setError(null); dialog.current?.showModal(); }}
        disabled={sending}
        className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-brand-primary-200 bg-white px-2.5 py-1.5 text-sm font-medium text-brand-primary-700 shadow-sm transition hover:border-brand-primary-300 hover:bg-brand-primary-50 disabled:opacity-50"
        title={buttonTitle}
        aria-label={showClientLabel || sending || success ? label : buttonTitle}
        aria-haspopup="dialog"
      >
        {sending ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : success
          ? <Check className="h-4 w-4" aria-hidden="true" />
          : <Mail className="h-4 w-4" aria-hidden="true" />}
        <span aria-live="polite">{label}</span>
      </button>

      <dialog
        ref={dialog}
        aria-labelledby={headingId}
        onCancel={event => { if (sending) event.preventDefault(); }}
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 text-left shadow-2xl backdrop:bg-black/30"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id={headingId} className="text-lg font-semibold text-zinc-900">{buttonTitle}</h2>
          <button type="button" className="text-sm font-medium text-zinc-600 hover:text-zinc-900" disabled={sending}
            onClick={() => dialog.current?.close()}>
            Cancel
          </button>
        </div>
        <div className="grid gap-3">
          {canEmail && (
            <button type="button" className={optionClass} disabled={sending} onClick={() => void submit('original')}>
              {activeMode === 'original' ? pendingLabel : 'Send email now'}
            </button>
          )}
          {canEmail && hasBeenSent && (
            <button type="button" className={optionClass} disabled={sending} onClick={() => void submit('reminder')}>
              {activeMode === 'reminder' ? pendingLabel : 'Send as Reminder'}
            </button>
          )}
          {canMarkManually && (
            <button type="button" className={optionClass} disabled={sending} onClick={() => void submit('manual')}>
              {activeMode === 'manual' ? pendingLabel : 'Mark as sent manually'}
              <span className="mt-1 block text-xs font-normal text-zinc-600">Use this if you already shared the invoice. No email will be sent.</span>
            </button>
          )}
        </div>
        {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
      </dialog>
    </div>
  );
}
