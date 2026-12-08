 'use client';

 import { useEffect, useRef, useState, useCallback } from 'react';
 import { usePathname, useRouter } from 'next/navigation';

const getStorageKey = (userId?: string) =>
  `clientwave-notification-counts:${userId || 'guest'}`;

type StoredCounts = {
  invite?: number;
  paid?: number;
  message?: number;
};

const loadCounts = (userId?: string): StoredCounts => {
  if (typeof window === 'undefined') return {};
  const stored = sessionStorage.getItem(getStorageKey(userId));
  if (!stored) return {};
  try {
    return JSON.parse(stored) as StoredCounts;
  } catch {
    return {};
  }
};

const saveCounts = (counts: StoredCounts, userId?: string) => {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(getStorageKey(userId), JSON.stringify(counts));
};

type Toast = {
  id: string;
  logicalKey: string;
  title: string;
  body: string;
  reverted?: boolean;
  partiallyRefunded?: boolean;
  isMessage?: boolean;
  timestamp: number;
};

/**
 * React-based toast listener with BroadcastChannel + light polling fallback.
 * - Throttles duplicates for same invoice/status to avoid double-firing (broadcast + poll)
 * - Chime only for positive events
 * - Distinct styling for refunded (red) and partially refunded (purple)
 * - Newest on top
 */
export function InviteConfirmListener({ userId }: { userId?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const isLandingPage = pathname === '/';
  const lastChimeRef = useRef<string | null>(null);
  const inviteCountRef = useRef<number | null>(null);
  const paidCountRef = useRef<number | null>(null);
  const messageCountRef = useRef<number | null>(null);
  const lastMessageIdRef = useRef<string | null>(null);
  const refundRef = useRef<{ key: string; timestamp: number } | undefined>(undefined);
  const pollingRef = useRef(false);
  const isVisibleRef = useRef(true);
  const recentKeysRef = useRef<Map<string, number>>(new Map());
  const bookingToastKeysRef = useRef<Set<string>>(new Set());
  const processedBookingKeysRef = useRef<Set<string>>(new Set());
  const processedCountChangesRef = useRef<Set<string>>(new Set());
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>(
    typeof Notification !== 'undefined' ? Notification.permission : 'denied',
  );
  const [notificationPromptDismissed, setNotificationPromptDismissed] = useState(false);
  const [localTabId, setLocalTabId] = useState<string | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  const [countsHydrated, setCountsHydrated] = useState(false);

  const persistCounts = useCallback(() => {
    saveCounts({
      invite: inviteCountRef.current ?? undefined,
      paid: paidCountRef.current ?? undefined,
      message: messageCountRef.current ?? undefined,
    }, userId);
  }, [userId]);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    const counts = loadCounts(userId);
    inviteCountRef.current = typeof counts.invite === 'number' ? counts.invite : null;
    paidCountRef.current = typeof counts.paid === 'number' ? counts.paid : null;
    messageCountRef.current = typeof counts.message === 'number' ? counts.message : null;
    lastMessageIdRef.current = null;
    processedCountChangesRef.current.clear();
    recentKeysRef.current.clear();
    setCountsHydrated(true);
  }, [userId]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setLocalTabId(window.sessionStorage.getItem('cw-tab-id'));
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const updateVisibility = () => {
      isVisibleRef.current = document.visibilityState === 'visible';
    };
    updateVisibility();
    document.addEventListener('visibilitychange', updateVisibility);
    return () => {
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, []);

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  const playChimeOnce = useCallback(
    (key: string, reverted?: boolean, soundType?: 'payment' | 'message' | 'success') => {
    if (reverted) return; // no chime on revert
    if (lastChimeRef.current === key) return;
    lastChimeRef.current = key;
    try {
      const soundFile =
        soundType === 'success'
          ? '/success-chime.mp3'
          : soundType === 'message'
          ? '/success-chime.mp3'
          : '/payment-chime.mp3';
      const audio = new Audio(soundFile);
      audio.volume = 0.7;
      audio.play().catch(() => {});
    } catch {
      // ignore audio failures
    }
  }, []);

  const triggerDesktopNotification = useCallback(
    (title: string, body: string) => {
      if (notificationPermission !== 'granted' || typeof Notification === 'undefined') {
        return;
      }
      try {
        new Notification(title, {
          body,
          icon: '/icon-192.png',
        });
      } catch {
        // ignore
      }
    },
    [notificationPermission],
  );

  const requestNotificationPermission = useCallback(async () => {
    if (typeof Notification === 'undefined') return;
    const result = await Notification.requestPermission();
    setNotificationPermission(result);
  }, []);

  const showToast = useCallback(
    (
      title: string,
      body: string,
      logicalKey: string,
      reverted?: boolean,
      partiallyRefunded?: boolean,
      isMessage?: boolean,
      soundType?: 'payment' | 'message' | 'success',
    ) => {
      const now = Date.now();
      const bucketKey = `${logicalKey}:${partiallyRefunded ? 'partial' : reverted ? 'rev' : isMessage ? 'msg' : 'paid'}`;
      const lastTime = recentKeysRef.current.get(bucketKey);
      if (lastTime && now - lastTime < 3000) {
        return; // throttle duplicate of same invoice/status within 3s
      }
      recentKeysRef.current.set(bucketKey, now);

      const id = `${logicalKey}-${now}`;
      playChimeOnce(id, reverted, soundType || (isMessage ? 'message' : 'payment'));
        setToasts((prev) => [
          ...prev,
          { id, logicalKey, title, body, reverted, partiallyRefunded, timestamp: now, isMessage },
        ]);
        triggerDesktopNotification(title, body);
      },
    [playChimeOnce, triggerDesktopNotification],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const processEvent = useCallback(
    (type: string | undefined, payload: any, newCount?: number) => {
      if (!type) return;
      if (type === 'invite-confirmed') {
        const user = payload?.user || {};
        const key = `invite-${user.email || user.name || Date.now()}`;
        const body = `${user.name || 'Someone'} (${user.email || 'email hidden'}) is now confirmed.`;
        showToast('Invite Confirmation', body, key, false, false, false, 'success');
        router.refresh();
        inviteCountRef.current = (inviteCountRef.current ?? 0) + 1;
        persistCounts();
        return;
      }
      if (type === 'booking-created') {
        const { ownerId: targetOwnerId, slotLabel, startTime } = payload || {};
        if (!userId || !targetOwnerId || userId !== targetOwnerId) {
          return;
        }
        if (payload?.tabId && payload.tabId === localTabId) {
          return;
        }
        const bookingFingerprint = `booking-${slotLabel ?? startTime ?? Date.now()}`;
        if (processedBookingKeysRef.current.has(bookingFingerprint)) {
          return;
        }
        const dateLabel = startTime
          ? new Date(startTime).toLocaleString('en-US', {
              month: 'short',
              day: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
              hour12: true,
            })
          : null;
      const stableKey = slotLabel ?? startTime ?? 'unknown';
      const bookingKey = `booking-${stableKey}`;
      if (bookingToastKeysRef.current.has(bookingKey)) {
        return;
      }
      bookingToastKeysRef.current.add(bookingKey);
        const body = slotLabel
          ? `New booking at ${slotLabel}`
          : `New booking scheduled${dateLabel ? ` for ${dateLabel}` : ''}`;
        showToast('New booking', body, bookingKey, false, false, false, 'success');
        processedBookingKeysRef.current.add(bookingFingerprint);
        setTimeout(() => {
          processedBookingKeysRef.current.delete(bookingFingerprint);
        }, 15000);
        return;
      }
      if (type === 'message-received') {
        const { messageId, fromId, fromName, text } = payload || {};
        // Skip notification if user is the sender
        if (fromId && userId && fromId === userId) {
          router.refresh();
          return;
        }
        if (messageId) {
          lastMessageIdRef.current = messageId;
        }
        const key = `message-${messageId || Date.now()}`;
        const body = `${fromName || 'Someone'}: ${text || 'New message'}`;
        showToast('New Message', body, key, false, false, true);
        router.refresh();
        messageCountRef.current = (messageCountRef.current ?? 0) + 1;
        persistCounts();
        return;
      }
      if (type === 'invoice-paid') {
        const { invoiceId, invoiceNumber, clientName, reverted, status } = payload || {};
        if (!invoiceId || (reverted && status !== "REFUNDED" && status !== "PARTIALLY_REFUNDED")) return;
        const key = `invoice-${invoiceId}`;
        const normalizedStatus = typeof status === 'string' ? status.toUpperCase() : '';
        const partiallyRefunded = Boolean(reverted) && normalizedStatus === 'PARTIALLY_REFUNDED';
        const fullyRefunded = Boolean(reverted) && !partiallyRefunded;
        
        const changeFingerprint = `${invoiceId}:${newCount}:${partiallyRefunded ? 'partial' : fullyRefunded ? 'rev' : 'paid'}`;

        // If we've already processed this exact change, skip it
        if (processedCountChangesRef.current.has(changeFingerprint)) {
          return;
        }

        // Mark this change as processed
        processedCountChangesRef.current.add(changeFingerprint);
        
        // Clean up old fingerprints after 15 seconds
        setTimeout(() => {
          processedCountChangesRef.current.delete(changeFingerprint);
        }, 15000);
        
        const label = invoiceNumber ? `Invoice #${invoiceNumber}` : `Invoice ${invoiceId}`;
        const clientLabel = clientName ? ` – ${clientName}` : '';
        const body = `${label}${clientLabel} was ${
          partiallyRefunded ? 'partially refunded' : fullyRefunded ? 'refunded' : 'marked paid'
        }.`;
        const title = partiallyRefunded
          ? 'Invoice Partially Refunded'
          : fullyRefunded
          ? 'Invoice Refunded'
          : 'Invoice Paid!';
        showToast(title, body, key, fullyRefunded, partiallyRefunded, false);
        router.refresh();
        if (typeof newCount === 'number') {
          paidCountRef.current = newCount;
        } else {
          paidCountRef.current = (paidCountRef.current ?? 0) + (fullyRefunded || partiallyRefunded ? -1 : 1);
        }
        persistCounts();
        return;
      }
    },
    [showToast, router, localTabId, persistCounts, userId],
  );

  // Treat cross-tab messages as a signal to refresh the signed-in viewer's data.
  useEffect(() => {
    if (!countsHydrated || !userId) return;
    let active = true;
    const poll = async () => {
      if (pollingRef.current) return;
      if (!isVisibleRef.current) return;
      pollingRef.current = true;
      try {
        // Invites
        try {
          const res = await fetch('/api/invite/status', { cache: 'no-store' });
          if (res.ok) {
            const data = (await res.json()) as {
              viewerId?: string; confirmedCount?: number;
              lastConfirmed?: { name?: string | null; email?: string | null };
            };
            if (!active || data.viewerId !== userId) return;
            const count = typeof data.confirmedCount === 'number' ? data.confirmedCount : null;
            if (count !== null) {
              if (inviteCountRef.current === null) {
                inviteCountRef.current = count;
                persistCounts();
              } else if (count > inviteCountRef.current) {
                processEvent('invite-confirmed', { user: data.lastConfirmed });
                inviteCountRef.current = count;
                persistCounts();
              }
            }
          }
        } catch {
          // ignore
        }

        // Paid invoices (detect both mark-paid and revert)
        try {
          const res = await fetch('/api/invoices/paid-status', { cache: 'no-store' });
          if (res.ok) {
            const data = (await res.json()) as {
              viewerId: string;
              paidCount: number;
              lastPaid?: { id: string; invoiceNumber: string; clientName?: string } | null;
              lastRefund?: { id: string; amount: number; timestamp: number; invoiceId: string; invoiceNumber: string; status: string; clientName?: string } | null;
            };
            if (!active || data.viewerId !== userId) return;
            const count = data.paidCount;
            const paid = data.lastPaid;
            if (paid && paidCountRef.current !== null && count > paidCountRef.current) {
              processEvent('invoice-paid', { ...paid, invoiceId: paid.id }, count);
            }
            const refund = data.lastRefund;
            const previous = refundRef.current;
            const key = refund ? `${refund.id}:${refund.amount}:${refund.status}` : '';
            if (refund && previous && key !== previous.key && refund.timestamp >= previous.timestamp) {
              processEvent('invoice-paid', { ...refund, reverted: true }, count);
            }
            refundRef.current = { key, timestamp: Math.max(previous?.timestamp ?? 0, refund?.timestamp ?? 0) };
            paidCountRef.current = count;
            persistCounts();
          }
        } catch {
          // ignore
        }

        // Messages (detect new unread messages)
        try {
          const res = await fetch('/api/messages/status', { cache: 'no-store' });
          if (res.ok) {
            const data = (await res.json()) as {
              viewerId?: string; messageCount?: number;
              lastMessage?: { id?: string | null; text?: string | null; fromId?: string | null; fromName?: string | null; sentAt?: number } | null;
            };
            if (!active || data.viewerId !== userId) return;
            const count = typeof data.messageCount === 'number' ? data.messageCount : null;
            if (count !== null) {
              const lastId = data.lastMessage?.id ?? null;
              const isNewId = lastId && lastId !== lastMessageIdRef.current;
              if (messageCountRef.current === null) {
                messageCountRef.current = count;
                persistCounts();
                if (lastId) {
                  lastMessageIdRef.current = lastId;
                }
              } else if (count > messageCountRef.current && data.lastMessage && isNewId) {
                processEvent('message-received', {
                  messageId: data.lastMessage.id,
                  fromId: data.lastMessage.fromId,
                  fromName: data.lastMessage.fromName,
                  text: data.lastMessage.text,
                }, count);
                messageCountRef.current = count;
                persistCounts();
                if (lastId) {
                  lastMessageIdRef.current = lastId;
                }
              } else if (lastId) {
                lastMessageIdRef.current = lastId;
              }
            }
          }
        } catch {
          // ignore
        }
      } finally {
        pollingRef.current = false;
      }
    };

    const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('clientwave-events');
    if (channel) channel.onmessage = ({ data }) => {
      if (data?.type === 'booking-created') processEvent(data.type, data.payload ?? data);
      else void poll();
    };
    const interval = process.env.NEXT_PUBLIC_DISABLE_POLLING === 'true' ? undefined : setInterval(poll, 15000);
    void poll();
    return () => { active = false; clearInterval(interval); channel?.close(); };
  }, [processEvent, persistCounts, countsHydrated, userId]);

  const showPermissionPrompt =
    isMounted &&
    notificationPermission === 'default' &&
    typeof Notification !== 'undefined' &&
    !isLandingPage &&
    !notificationPromptDismissed;

  if (!isMounted) {
    return null;
  }

  return (
    <>
      {showPermissionPrompt && (
        <div className="fixed bottom-24 right-4 z-50 w-72 space-y-2 rounded-xl border border-zinc-200 bg-white/90 p-3 text-xs text-zinc-700 shadow-lg backdrop-blur">
          <button
            type="button"
            onClick={() => setNotificationPromptDismissed(true)}
            className="absolute right-2 top-2 inline-flex h-5 w-5 items-center justify-center rounded border border-zinc-300 bg-white text-[10px] font-semibold text-zinc-600 hover:bg-zinc-100"
            aria-label="Dismiss notification prompt"
          >
            X
          </button>
          <p className="font-semibold text-zinc-900">Enable desktop alerts?</p>
          <p className="text-[10px] text-zinc-500">
            Grant browser notifications to hear the chime even when the tab is hidden.
          </p>
          <button
            type="button"
            onClick={requestNotificationPermission}
            className="inline-flex w-full items-center justify-center rounded-md border border-brand-primary-200 bg-brand-primary-50 px-3 py-1 text-[11px] font-semibold text-brand-primary-700 hover:bg-brand-primary-100"
          >
            Enable notifications
          </button>
        </div>
      )}
      {toasts.length ? (
        <div className="fixed bottom-24 right-4 z-50 space-y-3">
          {[...toasts].reverse().map((toast) => {
            const colors = toast.isMessage
              ? {
                  bg: 'border border-brand-accent-200 bg-brand-accent-50',
                  dot: 'bg-brand-accent-500',
                  title: 'text-brand-accent-800',
                  time: 'text-brand-accent-600',
                  body: 'text-brand-accent-700',
                  button: 'text-brand-accent-700 hover:text-brand-accent-900',
                }
              : toast.partiallyRefunded
              ? {
                  bg: 'border border-purple-200 bg-purple-50',
                  dot: 'bg-purple-500',
                  title: 'text-purple-800',
                  time: 'text-purple-600',
                  body: 'text-purple-700',
                  button: 'text-purple-700 hover:text-purple-900',
                }
              : toast.reverted
              ? {
                  bg: 'border border-rose-200 bg-rose-50',
                  dot: 'bg-rose-500',
                  title: 'text-rose-800',
                  time: 'text-rose-600',
                  body: 'text-rose-700',
                  button: 'text-rose-700 hover:text-rose-900',
                }
              : {
                  bg: 'border border-emerald-200 bg-emerald-50',
                  dot: 'bg-emerald-500',
                  title: 'text-emerald-800',
                  time: 'text-emerald-600',
                  body: 'text-emerald-700',
                  button: 'text-emerald-700 hover:text-emerald-900',
                };

            return (
              <div
                key={toast.id}
                className={`rounded-xl px-4 py-3 shadow-lg ${colors.bg} ${toast.isMessage ? 'cursor-pointer' : ''}`}
                onClick={() => {
                  if (toast.isMessage) {
                    router.push('/dashboard/messaging');
                  }
                }}
              >
                <div className="flex items-start gap-3">
                  <div className={`mt-0.5 h-2.5 w-2.5 rounded-full ${colors.dot}`} aria-hidden />
                  <div className="flex-1 space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className={`text-sm font-semibold ${colors.title}`}>{toast.title}</p>
                      <span className={`text-xs font-medium ${colors.time}`}>{formatTime(toast.timestamp)}</span>
                    </div>
                    <p className={`text-xs ${colors.body}`}>{toast.body}</p>
                  </div>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      dismissToast(toast.id);
                    }}
                    className={`ml-2 text-xs font-semibold ${colors.button}`}
                    aria-label="Dismiss"
                  >
                    ×
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </>
  );
}
