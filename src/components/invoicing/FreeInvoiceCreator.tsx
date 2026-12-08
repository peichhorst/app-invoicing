'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import DocumentPreview from './DocumentPreview';
import InvoiceAddressFields from './InvoiceAddressFields';
import CustomPaymentInstructions from './CustomPaymentInstructions';
import { buildFreeInvoice, freeInvoiceFilename, freeInvoiceSchema, type FreeInvoiceValues } from '@/lib/free-invoice';
import { getInvoiceLineDisplayAmount } from '@/lib/invoice-display';
import { resolveInvoicePaymentMethods } from '@/lib/invoice-presentation';

const emptyDraft: FreeInvoiceValues = {
  businessName: '', businessEmail: '', businessAddress: '', clientName: '', clientEmail: '', clientAddress: '',
  invoiceNumber: 'INV-001', issueDate: '', dueDate: '', notes: '', paymentInstructions: '', items: [],
};
const fieldPlaceholders: Partial<Record<keyof FreeInvoiceValues, string>> = {
  businessName: 'e.g. Jordan Lee or Northstar Studio',
  businessAddress: '123 Example Street\nSuite 200\nSpringfield, IL 62701',
  clientName: 'e.g. Alex Morgan or Acme Design Co.',
  clientAddress: '456 Sample Avenue\nSpringfield, IL 62702',
};
// Separate sender and recipient autofill groups so saved contact details do not cross-fill.
const fieldAutofill: Partial<Record<keyof FreeInvoiceValues, { name: string; autoComplete: string }>> = {
  businessName: { name: 'Company', autoComplete: 'section-sender organization' },
  businessEmail: { name: 'businessEmail', autoComplete: 'section-sender email' },
  businessAddress: { name: 'businessAddress', autoComplete: 'section-sender street-address' },
  clientName: { name: 'clientName', autoComplete: 'section-client name' },
  clientEmail: { name: 'clientEmail', autoComplete: 'section-client email' },
  clientAddress: { name: 'clientAddress', autoComplete: 'section-client street-address' },
};
const fieldClass = 'mt-1 w-full min-w-0 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-base text-zinc-900';

/** Anonymous invoice editor. Drafts and PDF generation remain in this tab; no workspace APIs are used. */
export default function FreeInvoiceCreator() {
  const [values, setValues] = useState<FreeInvoiceValues>(emptyDraft);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [useCustomInstructions, setUseCustomInstructions] = useState(false);
  const paymentInstructions = useCustomInstructions ? values.paymentInstructions : '';
  useEffect(() => {
    const today = new Date();
    const localDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    setValues(v => ({ ...v, issueDate: localDate }));
  }, []);

  const model = buildFreeInvoice({ ...values, paymentInstructions });
  const paymentOptions = values.paymentOptions ?? { venmoEnabled: false, venmoHandle: '', zelleEnabled: false, zelleHandle: '', checkEnabled: false, checkPayee: '' };
  const updatePaymentOption = (name: keyof NonNullable<FreeInvoiceValues['paymentOptions']>, value: boolean | string) => {
    setValues(current => ({ ...current, paymentOptions: { ...paymentOptions, [name]: value } }));
  };
  const setField = (name: keyof Omit<FreeInvoiceValues, 'items' | 'paymentOptions'>, value: string) => {
    setValues(v => ({ ...v, [name]: value })); setNotice('');
  };
  const updateItem = (index: number, name: keyof FreeInvoiceValues['items'][number], value: string | number) => {
    setValues(v => ({ ...v, items: v.items.map((item, i) => i === index ? { ...item, [name]: value } : item) })); setNotice('');
  };

  const download = async () => {
    setNotice('');
    if (useCustomInstructions && !paymentInstructions.trim()) {
      setErrors(['Enter custom payment instructions or uncheck the option.']);
      return;
    }
    const parsed = freeInvoiceSchema.safeParse({ ...values, paymentInstructions });
    if (!parsed.success) {
      setErrors([...new Set(parsed.error.issues.map(issue => issue.message))]);
      return;
    }
    setErrors([]); setBusy(true);
    try {
      const [{ pdf }, { InvoicePDF }] = await Promise.all([import('@react-pdf/renderer'), import('@/components/InvoicePDF')]);
      const data = buildFreeInvoice(parsed.data);
      const blob = await pdf(<InvoicePDF {...data} publicInvoice paymentInstructions={parsed.data.paymentInstructions} />).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = freeInvoiceFilename(parsed.data.invoiceNumber);
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      setNotice('Your PDF is ready. Your browser has started the download.');
    } catch {
      setErrors(['The PDF could not be generated. Your draft is still here. Please try again.']);
    } finally { setBusy(false); }
  };

  const field = (name: keyof Omit<FreeInvoiceValues, 'items' | 'paymentOptions'>, label: string, type = 'text', multiline = false, required = false) => (
    <label className="block min-w-0 text-sm font-medium text-zinc-800">
      {label}{required ? ' *' : ''}
      {multiline ? <textarea id={`free-invoice-${name}`} name={fieldAutofill[name]?.name ?? name} autoComplete={fieldAutofill[name]?.autoComplete ?? "off"} className={fieldClass} placeholder={fieldPlaceholders[name]} rows={3} maxLength={name.endsWith('Address') ? 500 : 1000} value={values[name]} onChange={e => setField(name, e.target.value)} /> :
        <input id={`free-invoice-${name}`} name={fieldAutofill[name]?.name ?? name} autoComplete={fieldAutofill[name]?.autoComplete ?? "off"} className={fieldClass} placeholder={fieldPlaceholders[name]} type={type} required={required} maxLength={name === 'invoiceNumber' ? 50 : 200} value={values[name]} onChange={e => setField(name, e.target.value)} />}
    </label>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-zinc-900">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="mb-8 max-w-3xl space-y-3">
          <h1 className="text-3xl font-black sm:text-5xl">Free invoice generator</h1>
          <p className="text-base text-zinc-700">Create your invoice, check the live preview and download a PDF.</p>
        </div>
        <div className="mx-auto max-w-4xl space-y-8">
          <form id="free-invoice-form" className="min-w-0 space-y-6" onSubmit={e => { e.preventDefault(); void download(); }}>
            <fieldset disabled={busy} className="min-w-0 space-y-6 disabled:opacity-70">
              <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5">
                <h2 className="text-xl font-bold">Your business</h2>
                {field('businessName', 'Business or personal name', 'text', false, true)}
                {field('businessEmail', 'Business email', 'email')}
                <InvoiceAddressFields section="sender" label="Business address" onChange={value => setField('businessAddress', value)} />
              </section>
              <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5">
                <h2 className="text-xl font-bold">Bill to</h2>
                {field('clientName', 'Client name', 'text', false, true)}
                {field('clientEmail', 'Client email', 'email')}
                <InvoiceAddressFields section="client" label="Client address" onChange={value => setField('clientAddress', value)} />
              </section>
              <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5">
                <h2 className="text-xl font-bold">Invoice details</h2>
                {field('invoiceNumber', 'Invoice number', 'text', false, true)}
                <div className="grid gap-4 sm:grid-cols-2">{field('issueDate', 'Issue date', 'date', false, true)}{field('dueDate', 'Due date', 'date')}</div>
              </section>
              <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5">
                <h2 className="text-xl font-bold">Line items</h2>
                {values.items.length === 0 && <p className="text-sm text-zinc-600">Add at least one line item to create your invoice.</p>}
                {values.items.map((item, index) => (
                  <div key={index} className="min-w-0 space-y-3 rounded-xl border border-zinc-200 p-3">
                    <label className="block text-sm font-medium">Description *<input aria-label={`Description ${index + 1}`} required maxLength={300} className={fieldClass} value={item.description} onChange={e => updateItem(index, 'description', e.target.value)} /></label>
                    <div className="grid grid-cols-3 gap-2">
                      <label className="text-sm font-medium">Quantity<input aria-label={`Quantity ${index + 1}`} className={fieldClass} type="number" min="1" max="100000" step="1" required value={item.quantity} onChange={e => updateItem(index, 'quantity', Number(e.target.value))} /></label>
                      <label className="text-sm font-medium">Rate (USD)<input aria-label={`Rate ${index + 1}`} className={fieldClass} type="number" min="0" max="1000000" step="0.01" required value={item.unitPrice} onChange={e => updateItem(index, 'unitPrice', Number(e.target.value))} /></label>
                      <label className="text-sm font-medium">Tax (%)<input aria-label={`Tax ${index + 1}`} className={fieldClass} type="number" min="0" max="100" step="0.01" required value={item.taxRate} onChange={e => updateItem(index, 'taxRate', Number(e.target.value))} /></label>
                    </div>
                    <button type="button" className="text-sm font-semibold text-red-700 underline" onClick={() => setValues(v => ({ ...v, items: v.items.filter((_, i) => i !== index) }))}>Remove line item {index + 1}</button>
                  </div>
                ))}
                <button type="button" disabled={values.items.length >= 50} className="rounded-lg border border-blue-700 px-4 py-2 font-semibold text-blue-700 disabled:opacity-50" onClick={() => setValues(v => ({ ...v, items: [...v.items, { description: '', quantity: 1, unitPrice: 0, taxRate: 0 }] }))}>Add line item</button>
                <p className="text-sm text-zinc-600">Up to 50 line items. Tax is entered per line.</p>
              </section>
              <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5">
                <h2 className="text-xl font-bold">Notes and payment instructions</h2>
                {field('notes', 'Notes', 'text', true)}

                <div className="space-y-3">
                  {([
                    ['venmoEnabled', 'venmoHandle', 'Venmo', 'Venmo handle', '@your-business'],
                    ['zelleEnabled', 'zelleHandle', 'Zelle', 'Zelle email or phone number', 'payments@example.com'],
                    ['checkEnabled', 'checkPayee', 'Check', 'Check payee', 'Your name or business name'],
                  ] as const).map(([enabledKey, detailKey, label, detailLabel, placeholder]) => (
                    <div key={enabledKey} className="space-y-2">
                      <label className="flex items-center gap-2 text-sm font-semibold text-zinc-800">
                        <input type="checkbox" checked={paymentOptions[enabledKey]} onChange={event => updatePaymentOption(enabledKey, event.target.checked)} className="h-4 w-4" />
                        {label}
                      </label>
                      {paymentOptions[enabledKey] && <label className="block text-sm font-medium text-zinc-800">{detailLabel}
                        <input required maxLength={detailKey === 'zelleHandle' ? 200 : detailKey === 'checkPayee' ? 150 : 100} className={fieldClass}
                          value={paymentOptions[detailKey]} placeholder={placeholder} onChange={event => updatePaymentOption(detailKey, event.target.value)} />
                      </label>}
                    </div>
                  ))}
                </div>
                <CustomPaymentInstructions enabled={useCustomInstructions} value={values.paymentInstructions}
                  onEnabledChange={setUseCustomInstructions} onChange={value => setField('paymentInstructions', value)} />
              </section>
            </fieldset>
          </form>
          <div className="min-w-0 space-y-6">
            <div role="region" aria-label="Invoice preview" className="rounded-2xl border border-zinc-200 bg-white p-3 sm:p-5">
              <div className="break-words [overflow-wrap:anywhere] [&_table]:table-fixed [&_th]:px-1 [&_td]:px-1 [&_th]:text-[10px] [&_td]:text-xs [&_th:first-child]:w-[34%] [&_th:nth-child(2)]:w-[12%] sm:[&_th]:px-2 sm:[&_td]:px-2 sm:[&_td]:text-sm">
                <DocumentPreview type="invoice" previewBadgeTone="dark" company={{ name: values.businessName || 'Your business', email: values.businessEmail, address: values.businessAddress }}
                  client={{ name: values.clientName || 'Your client', email: values.clientEmail, address: values.clientAddress }}
                  documentNumber={values.invoiceNumber} issueDate={values.issueDate ? new Date(values.issueDate + 'T12:00:00') : undefined} dueDate={values.dueDate ? new Date(values.dueDate + 'T12:00:00') : undefined}
                  lineItems={values.items.map(item => ({ description: item.description, quantity: item.quantity, rate: item.unitPrice, amount: getInvoiceLineDisplayAmount(item) }))}
                  totals={{ ...model.totals, currency: 'USD' }} notes={values.notes} manualPaymentInstructions={paymentInstructions} paymentMethods={resolveInvoicePaymentMethods(model.user, { includeQr: false, omitCountryFallback: true })} showPoweredByClientWave />
              </div>
            </div>
            <div className="space-y-3">
            {errors.length > 0 && <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-4 text-red-800"><p className="font-semibold">Check your invoice</p><ul className="list-inside list-disc">{errors.map(error => <li key={error}>{error}</li>)}</ul></div>}
            <button type="submit" form="free-invoice-form" disabled={busy} className="w-full rounded-xl bg-blue-700 px-5 py-3 font-semibold text-white disabled:opacity-60">{busy ? 'Creating PDF...' : 'Download PDF'}</button>
            {notice && <p role="status" className="text-sm text-green-800">{notice}</p>}
            </div>
            <aside className="space-y-3 rounded-2xl border border-blue-200 bg-blue-50 p-5">
              <h2 className="text-xl font-bold">Want to send invoices and track payments?</h2>
              <p className="text-base text-zinc-700">Create a ClientWave account to send invoices with online payment links, accept payments through your own Stripe account and track what has been paid.</p>
              <Link href="/login" className="inline-flex rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white">Try ClientWave</Link>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}
