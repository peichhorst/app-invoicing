'use client';

import { useCallback, useMemo } from 'react';
import { DocumentEditor, type DocumentEditorConfig } from '@/components/invoicing/DocumentEditor';
import { createInvoiceAction } from './actions';
import { buildUnpaidInvoiceRequest } from './submit';

type CreateInvoiceEditorClientProps = {
  editId?: string | null;
  preselectedClientId?: string;
  initialValues?: DocumentEditorConfig['initialValues'];
  invoiceError?: string | null;
};

function parseLocalDateInput(value?: string) {
  if (!value) return null;
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value;
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function calculateNextOccurrence(
  issueDateStr: string | undefined,
  interval: 'day' | 'week' | 'month' | 'quarter' | 'year' | undefined,
  dayOfMonth: number | undefined,
  dayOfWeek: number | undefined
): string | null {
  if (!issueDateStr || !interval) return null;
  const base = parseLocalDateInput(issueDateStr);
  if (!base) return null;

  if (interval === 'day') {
    const next = new Date(base);
    next.setDate(base.getDate() + 1);
    return next.toISOString();
  }

  if (interval === 'week') {
    const target = Math.min(Math.max(dayOfWeek ?? 1, 1), 7);
    const currentDow = base.getDay() === 0 ? 7 : base.getDay();
    let diff = target - currentDow;
    if (diff <= 0) diff += 7;
    const next = new Date(base);
    next.setDate(base.getDate() + diff);
    return next.toISOString();
  }

  const monthsToAdd = interval === 'quarter' ? 3 : interval === 'year' ? 12 : 1;
  const next = new Date(base);
  next.setDate(1);
  next.setMonth(next.getMonth() + monthsToAdd);
  const requestedDay = Math.max(dayOfMonth ?? base.getDate(), 1);
  const daysInMonth = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
  next.setDate(Math.min(requestedDay, daysInMonth));
  return next.toISOString();
}

export default function CreateInvoiceEditorClient({
  editId,
  preselectedClientId = '',
  initialValues,
  invoiceError,
}: CreateInvoiceEditorClientProps) {
  const isEdit = Boolean(editId);

  const mapValuesToInvoicePayload = useCallback((values: any, status: string) => {
    const shouldSendEmail = status === 'OPEN';
    const persistedStatus = status === 'DRAFT' ? 'OPEN' : status;
    const recurringEnabled = Boolean(values.recurringEnabled);
    const recurringInterval = recurringEnabled ? (values.recurringInterval ?? 'month') : null;
    const recurringDayOfMonth =
      recurringEnabled && recurringInterval !== 'week' && recurringInterval !== 'day'
        ? values.recurringDayOfMonth ?? null
        : null;
    const recurringDayOfWeek =
      recurringEnabled && recurringInterval === 'week'
        ? values.recurringDayOfWeek ?? 1
        : null;
    const nextOccurrence = recurringEnabled
      ? calculateNextOccurrence(
          values.issueDate,
          recurringInterval ?? undefined,
          recurringDayOfMonth ?? undefined,
          recurringDayOfWeek ?? undefined
        )
      : null;

    return {
      ...values,
      status: persistedStatus,
      sendEmail: shouldSendEmail,
      recurring: recurringEnabled,
      recurringFeeResponsibility: recurringEnabled
        ? values.recurringFeeResponsibility ?? 'business_absorbs'
        : null,
      recurringInterval,
      recurringDayOfMonth,
      recurringDayOfWeek,
      nextOccurrence,
    };
  }, []);

  const config: DocumentEditorConfig = useMemo(() => ({
    type: 'invoice',
    title: isEdit ? 'Edit Invoice' : 'Create Invoice',
    subtitle: isEdit
      ? 'Update invoice details and save changes.'
      : 'Select a client, add line items, and either save without sending or send the invoice immediately.',
    backHref: '/dashboard/invoices',
    enableRecurring: true,
    showTitle: true,
    enableTax: true,
    upgradeHref: '/payment?mode=subscription',
    lockClientSelection: isEdit ? Boolean(initialValues?.clientId) : false,
    initialValues: isEdit
      ? initialValues
      : preselectedClientId
        ? { clientId: preselectedClientId }
        : undefined,
    onSubmit: async (values, status) => {
      const selectedClientId = typeof values.clientId === 'string' ? values.clientId.trim() : '';
      if (!selectedClientId) {
        throw new Error('Please select a client before saving invoice.');
      }
      const payload = mapValuesToInvoicePayload(values, status);

      if (isEdit && editId) {
        const res = await fetch(`/api/invoices/${encodeURIComponent(editId)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error(await res.text());
        return res.json();
      }

      const shouldSendEmail = status === 'OPEN';

      if (shouldSendEmail) {
        const requestConfig = buildUnpaidInvoiceRequest({
          isEdit: false,
          editId: null,
          body: payload,
        });

        const res = await fetch(requestConfig.url, requestConfig.options);
        if (!res.ok) throw new Error(await res.text());
        return res.json();
      }

      return createInvoiceAction(payload);
    },
  }), [editId, initialValues, isEdit, mapValuesToInvoicePayload, preselectedClientId]);

  if (invoiceError) {
    return <div className="px-4 py-10 text-sm text-rose-600">{invoiceError}</div>;
  }

  return <DocumentEditor config={config} />;
}
