'use client';

import { DocumentEditor, type DocumentEditorConfig } from '@/components/invoicing/DocumentEditor';
import { useSearchParams } from 'next/navigation';

type ProposalEditorValues = {
  clientId?: string;
  leadId?: string;
  title?: string;
  description?: string;
  scope?: string;
  validUntil?: string;
  notes?: string;
  items: Array<{
    description: string;
    quantity: number;
    unitPrice: number;
  }>;
};

export default function CreateProposalPage() {
  const searchParams = useSearchParams();
  const leadId = searchParams.get('leadId') ?? '';
  const clientId = searchParams.get('clientId') ?? '';

  const config: DocumentEditorConfig = {
    type: 'proposal',
    title: 'Create Proposal',
    subtitle: 'Draft a proposal for your lead or client with detailed scope and pricing.',
    backHref: leadId ? `/dashboard/leads/${leadId}` : '/dashboard/proposals',
    showTitle: true,
    showDescription: true,
    showScope: true,
    showValidUntil: true,
    allowLeadSelection: true,
    initialValues: {
      clientId: clientId ?? '',
      leadId: leadId ?? '',
    },
    enableTax: false,
    onSubmit: async (values: ProposalEditorValues, status) => {
      const total = values.items.reduce((sum: number, item) => {
        return sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
      }, 0);

      const normalizedItems = values.items.map((item) => ({
        description: item.description.trim(),
        quantity: Number(item.quantity) || 0,
        rate: Number(item.unitPrice) || 0,
        amount: (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0),
      }));

      const res = await fetch('/api/proposals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: values.clientId || null,
          leadId: values.leadId || null,
          title: values.title?.trim(),
          description: values.description?.trim() || null,
          scope: values.scope?.trim() || null,
          validUntil: values.validUntil || null,
          notes: values.notes?.trim() || null,
          items: normalizedItems,
          total,
          status,
          type: 'PROPOSAL',
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || 'Failed to create proposal');
      }

      return res.json();
    },
  };

  return <DocumentEditor config={config} />;
}
