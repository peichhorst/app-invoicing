'use client';

import { useEffect, useState } from 'react';
import type { ClientOption } from '@/app/dashboard/(with-shell)/invoices/new/actions';

type UseLeadOptionsResult = {
  leads: ClientOption[];
  loading: boolean;
  error: string | null;
};

export function useLeadOptions(enabled = true): UseLeadOptionsResult {
  const [leads, setLeads] = useState<ClientOption[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;

    let isMounted = true;

    fetch('/api/leads', { credentials: 'include', cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(await response.text());
        }
        return response.json();
      })
      .then((data) => {
        if (!isMounted) return;
        const mapped = Array.isArray(data)
          ? data.map((lead) => ({
              id: lead.id,
              companyName: lead.companyName ?? '',
              contactName: lead.name ?? null,
              email: lead.email ?? null,
            }))
          : [];
        setLeads(mapped);
        setError(null);
      })
      .catch((err) => {
        if (!isMounted) return;
        console.error('Failed to load leads', err);
        setLeads([]);
        setError('Unable to load leads');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [enabled]);

  return { leads, loading, error };
}
