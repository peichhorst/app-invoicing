import Image from 'next/image';
import { Banknote, CircleCheck, Landmark, ReceiptText, Smartphone, Wallet } from 'lucide-react';
import { getPaidInvoicePresentation, type StatusPayment } from '@/lib/invoice-status';

/** Consistent method-aware paid status in both mobile cards and desktop rows. */
export function PaidInvoiceBadge({ payments }: { payments: StatusPayment[] }) {
  const { label, type } = getPaidInvoicePresentation(payments);
  const Icon = { check: ReceiptText, venmo: Smartphone, zelle: Landmark, cash: Banknote, other: Wallet, paid: CircleCheck, online: CircleCheck }[type];
  return <span data-payment-type={type} className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800">
    {type === 'online' ? <Image src="/stripe-logo.svg" alt="" aria-hidden="true" width={14} height={14} className="h-3.5 w-3.5" /> : <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />}
    {label}
  </span>;
}
