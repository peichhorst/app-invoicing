import { resolveInvoiceFeeMode } from '@/lib/invoice-fees';
import Link from 'next/link';
import prisma from '@/lib/prisma';
import { InvoiceStatus } from '@prisma/client';
import type { CSSProperties } from 'react';
import SignProposalAction from './SignProposalAction';
import SignatureBlock from '@/components/invoicing/SignatureBlock';
import ProposalDetailsSection from '@/components/invoicing/ProposalDetailsSection';
import DocumentHeader from '@/components/invoicing/shared/DocumentHeader';
import LineItemsTable from '@/components/invoicing/shared/LineItemsTable';
import TotalsSection from '@/components/invoicing/shared/TotalsSection';
import PaymentTermsFooter from '@/components/invoicing/shared/PaymentTermsFooter';
import { resolveInvoicePaymentMethods } from '@/lib/invoice-presentation';
import { getInvoiceDisplayTotals, getInvoiceLineDisplayAmount } from '@/lib/invoice-display';
import { getInvoiceStatusLabel } from '@/lib/invoice-status';
import ProposalSignatureForm from './ProposalSignatureForm';
import { buildProposalPartyAddress, resolveProposalParty } from '@/lib/proposal-party';

type ViewInvoicePageProps = {
  params: Promise<{ slug?: string }>;
  searchParams?: Promise<{ slug?: string | string[] }>;
};

function isMissingRecurringFeeColumnError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const maybeCode = (error as { code?: unknown }).code;
  if (maybeCode === 'P2022') return true;
  const message = error instanceof Error ? error.message : String(error);
  return message.includes('stripeFeeResponsibility');
}

const isUsableOfficialPdfUrl = (value?: string | null) => {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.includes('mock-cloudinary-url.com')) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const resolveBrandColor = (value?: string | null) => {
  if (!value) return null;
  const normalized = value.trim().toLowerCase();
  const colorMap: Record<string, string> = {
    purple: '#a855f7',
    blue: '#1d4ed8',
    green: '#22c55e',
    red: '#ef4444',
  };
  return colorMap[normalized] || value;
};

const buildBrandStyle = (value?: string | null): CSSProperties => {
  const brand = resolveBrandColor(value);
  if (!brand) return {};
  return {
    ['--color-brand-primary-500' as any]: brand,
    ['--color-brand-primary-600' as any]: brand,
    ['--color-brand-primary-700' as any]: brand,
    ['--color-brand-accent-500' as any]: brand,
    ['--color-brand-accent-600' as any]: brand,
    ['--color-brand-accent-700' as any]: brand,
  } as CSSProperties;
};

export default async function ViewInvoicePage({ params, searchParams }: ViewInvoicePageProps) {
  // Await both params and searchParams
  const resolvedParams = await params;
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  
  const fallbackSlug =
    resolvedSearchParams && (Array.isArray(resolvedSearchParams.slug) 
      ? resolvedSearchParams.slug[0] 
      : resolvedSearchParams.slug);
  
  const slug = resolvedParams.slug ?? fallbackSlug;
  
  if (!slug) {
    return (
      <div className="min-h-screen bg-[#d8e6f2] text-zinc-900">
        <div className="mx-auto max-w-4xl px-4 py-10">
          <p className="text-sm">Missing invoice identifier.</p>
        </div>
      </div>
    );
  }

  const invoiceWhere = { shortCode: slug, status: { notIn: [InvoiceStatus.VOID, InvoiceStatus.DRAFT] } };
  const invoiceBaseSelect = {
    id: true,
    shortCode: true,
    invoiceNumber: true,
    title: true,
    notes: true,
    issueDate: true,
    dueDate: true,
    paidAt: true,
    updatedAt: true,
    status: true,
    sentCount: true,
    recurring: true,
    currency: true,
    total: true,
    subTotal: true,
    taxAmount: true,
    amountPaid: true,
    pdfUrl: true,
    items: {
      orderBy: { createdAt: 'asc' as const },
      select: {
        id: true,
        name: true,
        description: true,
        quantity: true,
        unitPrice: true,
        taxRate: true,
        total: true,
      },
    },
    client: {
      select: {
        contactName: true,
        companyName: true,
        email: true,
        portalUser: {
          select: {
            portalToken: true,
          },
        },
      },
    },
  } as const;
  let invoice: any = null;
  try {
    invoice = await prisma.invoice.findFirst({
      where: invoiceWhere,
      select: {
        ...invoiceBaseSelect,
        recurringParent: { select: { stripeFeeResponsibility: true } },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            companyName: true,
            mailToAddressEnabled: true,
            mailToAddressTo: true,
            stripeAccountId: true,
            stripePublishableKey: true,
            venmoHandle: true,
            zelleHandle: true,
            company: {
              select: {
                mailToAddressEnabled: true,
                mailToAddressTo: true,
                name: true,
                logoUrl: true,
                email: true,
                phone: true,
                addressLine1: true,
                addressLine2: true,
                city: true,
                state: true,
                postalCode: true,
                country: true,
                stripeAccountId: true,
                stripePublishableKey: true,
                venmoHandle: true,
                zelleHandle: true,
                customPaymentInstructions: true,
              },
            },
          },
        },
      },
    });
  } catch (error) {
    if (!isMissingRecurringFeeColumnError(error)) {
      throw error;
    }
    invoice = await prisma.invoice.findFirst({
      where: invoiceWhere,
      select: {
        ...invoiceBaseSelect,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            companyName: true,
            mailToAddressEnabled: true,
            mailToAddressTo: true,
            stripeAccountId: true,
            stripePublishableKey: true,
            venmoHandle: true,
            zelleHandle: true,
            company: {
              select: {
                mailToAddressEnabled: true,
                mailToAddressTo: true,
                name: true,
                logoUrl: true,
                email: true,
                phone: true,
                addressLine1: true,
                addressLine2: true,
                city: true,
                state: true,
                postalCode: true,
                country: true,
                stripeAccountId: true,
                stripePublishableKey: true,
                venmoHandle: true,
                zelleHandle: true,
                customPaymentInstructions: true,
              },
            },
          },
        },
      },
    });
  }
  
  if (!invoice) {
    return await renderProposalView(slug);
  }

  const portalToken = invoice.client?.portalUser?.portalToken;
  const shortCode = invoice.shortCode ?? slug;
  const isPaid = invoice.status === 'PAID';
  const paidOn = invoice.paidAt || invoice.updatedAt
    ? new Date(invoice.paidAt ?? invoice.updatedAt).toLocaleDateString()
    : null;
  const appBase = process.env.NEXT_PUBLIC_APP_URL ?? 'https://clientwave.app';
  const invoiceUser = invoice.user;
  const brandStyle = buildBrandStyle(null);
  const recurringApplyStripeFee = resolveInvoiceFeeMode(invoice, invoiceUser?.company) === 'client_pays';
  const paymentMethods = resolveInvoicePaymentMethods(invoiceUser, {
    invoiceId: invoice.id,
    appBase,
    applyStripeFeeOverride: recurringApplyStripeFee,
  });
  const payOnlineAvailable = paymentMethods.payOnlineEnabled && !isPaid;
  const payLink = paymentMethods.payLink;
  const venmoLink = paymentMethods.venmoHandle
    ? `https://venmo.com/${paymentMethods.venmoHandle.replace(/^@/, '')}`
    : null;
  const mailToLines = (paymentMethods.checkToLines ?? []).filter((line) => line.trim().length > 0);
  const showMailBlock = Boolean(paymentMethods.checkEnabled) && mailToLines.length > 0;
  const totals = getInvoiceDisplayTotals(invoice);

  const invoiceClient = invoice.client;

  return (
    <div className="flex min-h-screen items-start justify-center bg-[#d8e6f2] px-4 pb-16 pt-10" style={brandStyle}>
      <div className="w-full max-w-5xl space-y-6 rounded-3xl border border-zinc-200 bg-white p-8 shadow-xl">
        <div className="space-y-6">
          {/* Status Badge */}
          <div className="flex items-center justify-between border-b border-gray-200 pb-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Invoice Status</p>
              <p
                className={`inline-block rounded-full px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] ${
                  isPaid ? 'bg-green-600 text-white' : 'bg-yellow-100 text-yellow-700'
                }`}
              >
                {isPaid ? 'PAID' : getInvoiceStatusLabel(invoice.status, invoice.sentCount)}
              </p>
            </div>
            <div className="text-right text-sm text-gray-600">
              <p>Shortcode: <span className="font-semibold text-gray-900">{shortCode}</span></p>
              {isPaid && paidOn && <p className="mt-1 text-green-600">Paid on {paidOn}</p>}
            </div>
          </div>

          {/* Document Header Component */}
          <DocumentHeader
            company={{
              name: invoiceUser.company?.name || invoiceUser.companyName || 'Your Company',
              logo: invoiceUser.company?.logoUrl || undefined,
              address: [
                invoiceUser.company?.addressLine1,
                invoiceUser.company?.addressLine2,
                [invoiceUser.company?.city, invoiceUser.company?.state, invoiceUser.company?.postalCode]
                  .filter(Boolean)
                  .join(', '),
                invoiceUser.company?.country || 'USA',
              ].filter(Boolean).join('\n'),
              email: invoiceUser.email || undefined,
              phone: invoiceUser.phone || undefined,
            }}
            client={{
              name: invoiceClient?.contactName || '',
              companyName: invoiceClient?.companyName || undefined,
              email: invoiceClient?.email || undefined,
              address: undefined,
            }}
            documentNumber={invoice.invoiceNumber}
            documentTitle={invoice.title || undefined}
            documentDate={invoice.issueDate ? new Date(invoice.issueDate) : undefined}
            dueDate={invoice.dueDate ? new Date(invoice.dueDate) : undefined}
            documentType="invoice"
          />

          {/* Line Items Table Component */}
          <LineItemsTable
            items={invoice.items.map((item) => ({
              description: item.name + (item.description ? `\n${item.description}` : ''),
              quantity: Number(item.quantity) || 0,
              rate: Number(item.unitPrice) || 0,
              amount: getInvoiceLineDisplayAmount(item),
            }))}
          />

          {/* Totals Section Component */}
          <TotalsSection
            subtotal={totals.subtotal}
            tax={totals.tax}
            total={totals.total}
            currency={invoice.currency ?? 'USD'}
          />

          {/* Payment Terms Footer Component */}
          <PaymentTermsFooter
            notes={invoice.notes?.trim() ? invoice.notes : 'No notes added.'}
            documentType="invoice"
          />

          {!isPaid && (payOnlineAvailable || showMailBlock || venmoLink || paymentMethods.zelleHandle || paymentMethods.customInstructions) && (
            <div className="space-y-4 rounded-lg border border-zinc-200 bg-zinc-50 p-4">
              <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-700">
                Payment Methods
              </h3>
              {payOnlineAvailable && (
                <div>
                  <Link
                    href={payLink}
                    className="inline-flex items-center justify-center rounded-lg bg-brand-primary-600 px-4 py-2 text-sm font-semibold text-[var(--color-brand-contrast)] transition hover:bg-brand-primary-700"
                  >
                    Pay Invoice Online
                  </Link>
                </div>
              )}
              {(venmoLink || paymentMethods.zelleHandle || showMailBlock) && (
                <div className="flex flex-wrap gap-3">
                  {venmoLink && (
                    <div className="w-full min-w-0 flex-[1_1_9rem] rounded-lg border border-zinc-200 bg-white p-3 [overflow-wrap:anywhere]">
                      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-700">Venmo</p>
                      <a href={venmoLink} className="mt-2 block text-sm text-brand-primary-700 underline" target="_blank" rel="noreferrer">
                        {paymentMethods.venmoHandle}
                      </a>
                    </div>
                  )}
                  {paymentMethods.zelleHandle && (
                    <div className="w-full min-w-0 flex-[1_1_9rem] rounded-lg border border-zinc-200 bg-white p-3 [overflow-wrap:anywhere]">
                      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-700">Zelle</p>
                      <p className="mt-2 text-sm text-zinc-700">{paymentMethods.zelleHandle}</p>
                    </div>
                  )}
                  {showMailBlock && (
                    <div className="w-full min-w-0 flex-[1.4_1_12rem] rounded-lg border border-zinc-200 bg-white p-3 [overflow-wrap:anywhere]">
                      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-700">Check</p>
                      <div className="mt-2 space-y-1 text-sm text-zinc-700">
                        <p>Make Checks Payable To:</p>
                        {mailToLines.map((line, index) => (
                          <p key={index}>{line}</p>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
              {paymentMethods.customInstructions && <p className="whitespace-pre-wrap [overflow-wrap:anywhere] text-sm text-zinc-700">{paymentMethods.customInstructions}</p>}
            </div>
          )}

          <SignProposalAction slug={shortCode} initialStatus={invoice.status} />

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 border-t border-gray-200 pt-6">
            {portalToken && (
              <Link
                href={`/client/${encodeURIComponent(portalToken)}`}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                ← Back to portal
              </Link>
            )}
            {!isPaid && isUsableOfficialPdfUrl(invoice.pdfUrl) ? (
              <a
                href={invoice.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                Download Official PDF
              </a>
            ) : (
              <Link
                href={`/p/${shortCode}/pdf`}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                Download PDF
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

async function renderProposalView(slug: string) {
  const proposal = await prisma.proposal.findFirst({
    where: { id: slug },
    include: {
      client: true,
      lead: true,
      user: { include: { company: true } },
    },
  });

  if (!proposal) {
    return (
      <div className="min-h-screen bg-[#d8e6f2] text-zinc-900">
        <div className="mx-auto max-w-4xl px-4 py-10">
          <p className="text-sm">We couldn't find a proposal with that link.</p>
        </div>
      </div>
    );
  }

  const rawItems = JSON.parse(typeof proposal.lineItems === 'string' ? proposal.lineItems : '[]');
  const parsedItems = Array.isArray(rawItems) ? rawItems : [];
  const lineItems = parsedItems.map((item: any) => ({
    description: [item.name, item.description].filter(Boolean).join('\n'),
    quantity: Number(item.quantity) || 0,
    rate: Number(item.rate) || 0,
    amount:
      Number(item.amount) ||
      (Number(item.quantity) || 0) * (Number(item.rate) || 0),
  }));
  const subtotal = lineItems.reduce((sum, item) => sum + (item.amount || 0), 0);
  const taxRate = Number(proposal.taxRate ?? 0);
  const taxAmount = taxRate > 0 ? subtotal * (taxRate / 100) : 0;
  const totals = {
    subtotal,
    tax: taxAmount,
    total: Number(proposal.total) || subtotal + taxAmount,
  };
  const currency = proposal.currency || 'USD';
  const proposalParty = resolveProposalParty(proposal);
  const companyContact = proposal.user;
  const companyInfo = {
    name:
      companyContact?.company?.name ||
      companyContact?.companyName ||
      'Your Company',
    logo: companyContact?.company?.logoUrl || undefined,
    address: [
      companyContact?.company?.addressLine1,
      companyContact?.company?.addressLine2,
      [
        companyContact?.company?.city,
        companyContact?.company?.state,
        companyContact?.company?.postalCode,
      ]
        .filter(Boolean)
        .join(', '),
      companyContact?.company?.country,
    ]
      .filter(Boolean)
      .join('\n'),
    email: companyContact?.company?.email || companyContact?.email || undefined,
    phone: companyContact?.company?.phone || companyContact?.phone || undefined,
  };
  const brandStyle = buildBrandStyle(companyContact?.company?.primaryColor ?? null);
  const clientInfo = {
    name: proposalParty.contactName || '',
    companyName: proposalParty.companyName || undefined,
    email: proposalParty.email || undefined,
    address: buildProposalPartyAddress(proposalParty) || undefined,
  };
  const status = proposal.status ?? 'UNKNOWN';
  const isSigned = ['SIGNED', 'COMPLETED'].includes(status);
  const signedOn = proposal.updatedAt
    ? new Date(proposal.updatedAt).toLocaleDateString()
    : null;
  const documentLabel = proposal.type === 'CONTRACT' ? 'Contract' : 'Proposal';
  const legalNote =
    proposal.type === 'CONTRACT'
      ? 'This is a legally binding agreement once you sign.'
      : undefined;

  return (
    <div className="flex min-h-screen items-start justify-center bg-[#d8e6f2] px-4 pb-16 pt-10" style={brandStyle}>
      <div className="w-full max-w-5xl space-y-6 rounded-3xl border border-zinc-200 bg-white p-8 shadow-xl text-zinc-900">
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-zinc-200 pb-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{documentLabel} status</p>
              <p
                className={`inline-block rounded-full px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] ${
                  isSigned ? 'bg-green-600 text-white' : 'bg-yellow-100 text-yellow-700'
                }`}
              >
                {status}
              </p>
            </div>
            <div className="text-right text-sm text-zinc-600">
              <p>Document: <span className="font-semibold text-zinc-900">{proposal.id.slice(0, 8).toUpperCase()}</span></p>
              {isSigned && signedOn && (
                <p className="mt-1 text-green-600">Signed on {signedOn}</p>
              )}
            </div>
          </div>

          <DocumentHeader
            company={{
              name: companyInfo.name,
              logo: companyInfo.logo,
              address: companyInfo.address,
              email: companyInfo.email,
              phone: companyInfo.phone,
            }}
            client={{
              name: clientInfo.name,
              companyName: clientInfo.companyName,
              email: clientInfo.email,
              address: undefined,
            }}
            documentNumber={proposal.id.slice(0, 8).toUpperCase()}
            documentDate={proposal.createdAt ? new Date(proposal.createdAt) : undefined}
            dueDate={proposal.validUntil ? new Date(proposal.validUntil) : undefined}
            documentType={proposal.type === 'CONTRACT' ? 'contract' : 'proposal'}
          />

          <ProposalDetailsSection
            title={proposal.title}
            description={proposal.description}
            scope={proposal.scope}
            createdAt={proposal.createdAt}
            validUntil={proposal.validUntil}
            signedAt={proposal.signedAt}
            showTimeline
          />

          <LineItemsTable items={lineItems} />

          <TotalsSection subtotal={totals.subtotal} tax={totals.tax} total={totals.total} currency={currency} />

          <PaymentTermsFooter
            paymentTerms={proposal.notes || undefined}
            documentType={proposal.type === 'CONTRACT' ? 'contract' : 'proposal'}
            showThankYou={false}
          />
          {legalNote && (
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 text-sm text-zinc-800">
              {legalNote}
            </div>
          )}

          <ProposalSignatureForm
            proposalId={proposal.id}
            initialStatus={status}
            clientName={proposalParty.displayName}
            signatureUrl={proposal.signatureUrl}
            signerName={proposalParty.displayName}
            documentType={proposal.type}
          />
          {isSigned && (
            <SignatureBlock
              signedBy={proposalParty.displayName}
              signedAt={proposal.signedAt}
              signatureUrl={proposal.signatureUrl}
            />
          )}
          
          <div className="flex flex-wrap items-center gap-3 border-t border-zinc-200 pt-6">
            {isUsableOfficialPdfUrl(proposal.pdfUrl) ? (
              <a
                href={proposal.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50"
              >
                Download Official PDF
              </a>
            ) : (
              <Link
                href={`/p/${proposal.id}/pdf`}
                className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50"
              >
                Download PDF
              </Link>
            )}
          </div>
          
          <p className="text-center text-sm font-medium text-gray-500">
            Thank you for your business!
          </p>
        </div>
      </div>
    </div>
  );
}
