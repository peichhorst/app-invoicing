'use client';

import { useState } from 'react';
import { Check, ChevronDown, Copy } from 'lucide-react';

type SchedulingShareEmbedSectionProps = {
  bookingLink?: string | null;
  embedSnippet?: string | null;
  showBookingLink?: boolean;
  showEmbedSnippet?: boolean;
  hasAnyActiveDay: boolean;
  activeDaySummaries: string[];
  compactInnerSectionHeadings?: boolean;
  manageAvailabilityHref?: string | null;
  manageAvailabilityLabel?: string;
};

export function SchedulingShareEmbedSection({
  bookingLink,
  embedSnippet,
  showBookingLink = true,
  showEmbedSnippet = true,
  hasAnyActiveDay,
  activeDaySummaries,
  compactInnerSectionHeadings = false,
  manageAvailabilityHref: _manageAvailabilityHref = null,
  manageAvailabilityLabel: _manageAvailabilityLabel = 'Manage Availability Settings',
}: SchedulingShareEmbedSectionProps) {
  const [copied, setCopied] = useState(false);
  const [copiedBookingLink, setCopiedBookingLink] = useState(false);
  const [availabilityAccordionOpen, setAvailabilityAccordionOpen] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);

  const innerHeadingClass = compactInnerSectionHeadings
    ? 'text-sm font-semibold uppercase tracking-[0.25em] text-brand-primary-700'
    : 'text-xl font-bold uppercase tracking-[0.3em] bg-brand-primary-600 text-[var(--color-brand-contrast)] px-4 py-2 text-center rounded-xl';

  const handleCopyEmbed = async () => {
    if (!embedSnippet) return;
    try {
      await navigator.clipboard.writeText(embedSnippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyError('Failed to copy to clipboard');
      setTimeout(() => setCopyError(null), 3000);
    }
  };

  const handleCopyBookingLink = async () => {
    if (!bookingLink) return;
    try {
      await navigator.clipboard.writeText(bookingLink);
      setCopiedBookingLink(true);
      setTimeout(() => setCopiedBookingLink(false), 2000);
    } catch {
      setCopyError('Failed to copy booking link');
      setTimeout(() => setCopyError(null), 3000);
    }
  };

  if (!showBookingLink && !showEmbedSnippet) return null;

  return (
    <div
      className="space-y-3 rounded-2xl border border-zinc-200 bg-white/90 p-4 shadow-sm"
      aria-disabled={!hasAnyActiveDay}
    >
      <h3 className={innerHeadingClass}>Share & Embed</h3>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-zinc-500">Share your booking page or embed the scheduler on your site.</p>
          {copyError && <p className="mt-1 text-xs font-medium text-rose-700">{copyError}</p>}
        </div>
      </div>

      {!hasAnyActiveDay && (
        <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-600">
          Choose available days below to enable your booking link and embed widget.
        </div>
      )}

      {activeDaySummaries.length > 0 && (
        <div className="rounded-xl border border-zinc-200 bg-zinc-50">
          <button
            type="button"
            onClick={() => setAvailabilityAccordionOpen((prev) => !prev)}
            className="flex w-full items-center justify-between px-3 py-2 text-left"
          >
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-600">
              Availability slots ({activeDaySummaries.length})
            </span>
            <ChevronDown
              className={`h-4 w-4 text-zinc-500 transition-transform ${availabilityAccordionOpen ? 'rotate-180' : ''}`}
            />
          </button>
          {availabilityAccordionOpen && (
            <div className="border-t border-zinc-200 px-3 py-2">
              <ul className="space-y-1 text-xs text-zinc-700">
                {activeDaySummaries.map((summary) => (
                  <li key={summary}>{summary}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {showBookingLink && bookingLink && (
        <div className="rounded-2xl border border-dashed border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-brand-primary-700">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              Public booking link:
              <a
                className={`ml-1 font-mono underline ${hasAnyActiveDay ? '' : 'pointer-events-none opacity-60'}`}
                href={bookingLink}
                target={hasAnyActiveDay ? '_blank' : undefined}
                rel={hasAnyActiveDay ? 'noreferrer' : undefined}
              >
                {bookingLink}
              </a>
            </div>
            <button
              type="button"
              onClick={handleCopyBookingLink}
              disabled={!hasAnyActiveDay}
              className="inline-flex items-center gap-2 rounded-lg border border-brand-primary-300 bg-brand-primary-600 px-3 py-2 text-sm font-semibold text-[var(--color-brand-contrast)] shadow-sm transition hover:border-brand-primary-600 hover:bg-brand-primary-700 disabled:cursor-not-allowed disabled:border-zinc-200 disabled:bg-zinc-300 disabled:text-zinc-600"
            >
              {copiedBookingLink ? (
                <>
                  <Check className="h-4 w-4" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copy
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {showEmbedSnippet && embedSnippet && (
        <div className="space-y-3 rounded-2xl border border-zinc-200 bg-white/90 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-zinc-500">Paste this snippet onto your site.</p>
            </div>
            <button
              type="button"
              onClick={handleCopyEmbed}
              disabled={!hasAnyActiveDay}
              className="flex items-center gap-2 rounded-lg border border-brand-primary-300 bg-brand-primary-600 px-3 py-2 text-sm font-semibold text-[var(--color-brand-contrast)] shadow-sm transition hover:border-brand-primary-600 hover:bg-brand-primary-700 disabled:cursor-not-allowed disabled:border-zinc-200 disabled:bg-zinc-300 disabled:text-zinc-600"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copy
                </>
              )}
            </button>
          </div>
          <div className="rounded-lg bg-zinc-900/5 px-3 py-2 text-xs text-zinc-600">
            <code className="block whitespace-pre-wrap font-mono">{embedSnippet}</code>
          </div>
        </div>
      )}

    </div>
  );
}
