'use client';

import { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Mail, PlugZap } from 'lucide-react';
import { GoogleCalendarConnect } from '@/components/GoogleCalendarConnect';

type IntegrationsPanelProps = {
  userId: string;
  googleCalendarConnected?: boolean | null;
  googleCalendarEmail?: string | null;
  initialOutboundEmailProvider?: 'clientwave' | 'google' | null;
};

export default function IntegrationsPanel({
  userId,
  googleCalendarConnected = false,
  googleCalendarEmail = null,
  initialOutboundEmailProvider = 'clientwave',
}: IntegrationsPanelProps) {
  const [isGoogleConnected, setIsGoogleConnected] = useState(Boolean(googleCalendarConnected));
  const [outboundEmailProvider, setOutboundEmailProvider] = useState<'clientwave' | 'google'>(
    initialOutboundEmailProvider === 'google' ? 'google' : 'clientwave',
  );
  const [isSavingProvider, setIsSavingProvider] = useState(false);
  const [providerMessage, setProviderMessage] = useState<string | null>(null);
  const [providerError, setProviderError] = useState<string | null>(null);

  const effectiveOutboundProvider = isGoogleConnected ? outboundEmailProvider : 'clientwave';
  const providerOptions = useMemo(
    () => [
      {
        key: 'clientwave' as const,
        title: 'Send from ClientWave',
        description: 'Use ClientWave mail delivery for outgoing invoice and workflow emails.',
        disabled: false,
      },
      {
        key: 'google' as const,
        title: 'Send from connected Gmail',
        description: isGoogleConnected
          ? 'Use the connected Google mailbox when email flows call the user-send path.'
          : 'Connect Google first to enable Gmail sending.',
        disabled: !isGoogleConnected,
      },
    ],
    [isGoogleConnected],
  );

  const handleProviderChange = async (nextProvider: 'clientwave' | 'google') => {
    if (nextProvider === outboundEmailProvider || (nextProvider === 'google' && !isGoogleConnected)) {
      return;
    }

    setIsSavingProvider(true);
    setProviderError(null);
    setProviderMessage(null);

    try {
      const response = await fetch('/api/auth/integrations/email-provider', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ outboundEmailProvider: nextProvider }),
      });

      const payload = (await response.json().catch(() => null)) as
        | { outboundEmailProvider?: 'clientwave' | 'google'; error?: string }
        | null;

      if (!response.ok) {
        throw new Error(payload?.error || 'Failed to save email sending preference.');
      }

      setOutboundEmailProvider(payload?.outboundEmailProvider === 'google' ? 'google' : 'clientwave');
      setProviderMessage('Email sending preference saved.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save email sending preference.';
      setProviderError(message);
    } finally {
      setIsSavingProvider(false);
    }
  };

  const handleGoogleConnectionStateChange = (connected: boolean) => {
    setIsGoogleConnected(connected);
    setProviderMessage(null);
    setProviderError(null);
    if (!connected) {
      setOutboundEmailProvider('clientwave');
    }
  };

  return (
    <div className="rounded-2xl border border-brand-primary-600 bg-white shadow-sm">
      <h2 className="rounded-t-2xl bg-brand-primary-600 px-4 py-2 text-center text-xl font-bold uppercase tracking-[0.3em] text-[var(--color-brand-contrast)]">
        Integrations
      </h2>
      <div className="space-y-6 p-6">
        <section className="rounded-2xl border border-zinc-200 bg-white/90 p-4 shadow-sm">
          <div className="mb-4 flex items-start gap-3">
            <div className="rounded-xl bg-brand-primary-50 p-2 text-brand-primary-700">
              <Calendar className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-primary-700">
                Google
              </h3>
              <p className="text-sm text-zinc-600">
                Connect your Google account for calendar sync and optional Gmail-based sending from the same
                integration surface.
              </p>
            </div>
          </div>
          <GoogleCalendarConnect
            initialConnected={isGoogleConnected}
            initialEmail={googleCalendarEmail}
            userId={userId}
            embedded
            connectLabel="Connect Google"
            onConnectionStateChange={handleGoogleConnectionStateChange}
          />
        </section>

        <section className="rounded-2xl border border-zinc-200 bg-white/90 p-4 shadow-sm">
          <div className="mb-4 flex items-start gap-3">
            <div className="rounded-xl bg-brand-primary-50 p-2 text-brand-primary-700">
              <Mail className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-primary-700">
                Outgoing Email
              </h3>
              <p className="text-sm text-zinc-600">
                Choose whether user-sent emails go through ClientWave delivery or the connected Gmail account.
              </p>
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {providerOptions.map((option) => {
              const selected = effectiveOutboundProvider === option.key;
              return (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => handleProviderChange(option.key)}
                  disabled={option.disabled || isSavingProvider}
                  className={`rounded-2xl border-2 p-4 text-left transition ${
                    selected
                      ? 'border-emerald-600 bg-emerald-50'
                      : 'border-zinc-200 bg-white hover:border-brand-primary-300 hover:bg-brand-primary-50'
                  } ${option.disabled ? 'cursor-not-allowed opacity-60' : ''}`}
                  aria-pressed={selected}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-zinc-900">{option.title}</div>
                      <p className="mt-1 text-xs text-zinc-500">{option.description}</p>
                    </div>
                    <div
                      className={`mt-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                        selected ? 'border-emerald-600 bg-emerald-600' : 'border-zinc-300 bg-white'
                      }`}
                    >
                      {selected && <CheckCircle2 className="h-3.5 w-3.5 text-white" />}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          {providerMessage && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              {providerMessage}
            </div>
          )}
          {providerError && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {providerError}
            </div>
          )}
          {!isGoogleConnected && (
            <div className="mt-4 rounded-xl border border-dashed border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-600">
              Gmail sending stays unavailable until a Google account is connected above.
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-zinc-200 bg-zinc-50/80 p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-white p-2 text-zinc-500 shadow-sm">
              <PlugZap className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-semibold uppercase tracking-[0.25em] text-zinc-700">Coming Soon</h3>
              <p className="text-sm text-zinc-600">
                QuickBooks and future third-party connections will be managed here.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
