import type { Metadata } from 'next';
import FreeInvoiceCreator from '@/components/invoicing/FreeInvoiceCreator';

export const metadata: Metadata = {
  title: 'Free Invoice Generator - Preview & Download PDF | ClientWave',
  description: 'Create an invoice, preview it live and download a free PDF. No login or email signup required. Your draft stays in this browser tab.',
  alternates: { canonical: '/free-invoice-generator' },
};

export default function FreeInvoiceGeneratorPage() {
  return <FreeInvoiceCreator />;
}
