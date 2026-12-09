'use client';

import { useEffect, useId, useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { addMonths, format } from 'date-fns';
import { GripVertical, Plus } from 'lucide-react';
import { productLineValues, compatibleInvoiceProducts, productInvoiceInterval, type InvoiceProductOption } from '@/lib/invoice-products';
import { resolveInvoiceFeeChoice, type InvoiceFeeChoice } from '@/lib/invoice-fees';
import { ClientForm, type ClientFormValues } from '@/components/ClientForm';
import DocumentPreview from '@/components/invoicing/DocumentPreview';
import { useClientOptions } from '@/components/invoicing/useClientOptions';
import { useLeadOptions } from '@/components/invoicing/useLeadOptions';
import { ClientSelect } from '@/components/invoicing/ClientSelect';
import {
  getRecurringPaymentTerms,
  resolveInvoiceCompanyPreview,
  resolveInvoicePaymentMethods,
} from '@/lib/invoice-presentation';

export type DocumentType = 'invoice' | 'recurring-invoice' | 'proposal' | 'contract';

export type DocumentEditorConfig = {
  type: DocumentType;
  title: string;
  subtitle?: string;
  backHref: string;
  enableRecurring?: boolean; // Show recurring toggle (invoices only)
  alwaysRecurring?: boolean; // Force recurring mode (recurring invoices)
  requireSignature?: boolean; // Contracts need signature
  showTitle?: boolean; // Optional title field
  showScope?: boolean; // Proposals/contracts have scope
  showDescription?: boolean; // Proposals have description
  showValidUntil?: boolean; // Proposals have valid until date
  allowLeadSelection?: boolean; // Proposal can be attached to a lead before conversion
  enableTax?: boolean; // Invoices support tax
  upgradeHref?: string; // Upgrade link for Pro features
  lockClientSelection?: boolean; // Prevent client reassignment in edit mode
  initialValues?: Partial<{
    invoiceNumber: string;
    clientId: string;
    leadId: string;
    title: string;
    description: string;
    scope: string;
    issueDate: string;
    dueDate: string;
    validUntil: string;
    notes: string;
    recurringEnabled: boolean;
    stripeFeeResponsibility: InvoiceFeeChoice;
    recurringFeeResponsibility: 'business_absorbs' | 'client_pays';
    recurringInterval: 'day' | 'week' | 'month' | 'quarter' | 'year';
    recurringDayOfMonth: number;
    recurringDayOfWeek: number;
    items: Array<{
      productId?: string | null;
      description: string;
      quantity: number;
      unitPrice: number;
      taxRate?: number;
      taxEnabled?: boolean;
    }>;
  }>;
  onSubmit: (values: any, status: string) => Promise<{ id?: string; invoiceNumber?: string }>;
};

const lineItemSchema = z.object({
  productId: z.string().nullable().optional(),
  description: z.string().min(1, 'Description is required'),
  quantity: z.number().int('Quantity must be a whole number').min(1, 'Quantity must be at least 1'),
  unitPrice: z.number().min(0, 'Unit price must be 0 or greater'),
  taxRate: z.number().min(0, 'Tax rate must be 0 or greater').optional(),
  taxEnabled: z.boolean().optional(),
});

const createSchema = (config: DocumentEditorConfig) =>
  z
    .object({
      clientId: z.string().optional(),
      leadId: z.string().optional(),
      title: config.showTitle
        ? z.string().max(200, 'Title must be 200 characters or fewer').optional()
        : z.string().optional(),
      description: config.showDescription ? z.string().optional() : z.string().optional(),
      scope: config.showScope ? z.string().optional() : z.string().optional(),
      issueDate: z.string().min(1, 'Issue date is required'),
      dueDate: z.string().optional(),
      validUntil: config.showValidUntil ? z.string().optional() : z.string().optional(),
      notes: z.string().max(1000, 'Notes must be under 1000 characters').optional().or(z.literal('')),
      applyToRecurring: z.boolean().optional(),
      recurringEnabled: z.boolean().optional(),
      stripeFeeResponsibility: z.enum(['default', 'business_absorbs', 'client_pays']).optional(),
      recurringFeeResponsibility: z.enum(['business_absorbs', 'client_pays']).optional(),
      recurringInterval: z.enum(['day', 'week', 'month', 'quarter', 'year']).optional(),
      recurringDayOfMonth: z.number().int().min(1).max(31).optional(),
      recurringDayOfWeek: z.number().int().min(1).max(7).optional(),
      items: z.array(lineItemSchema).min(1, 'Add at least one line item'),
    })
    .refine(
      (data) => {
        if (config.allowLeadSelection) {
          return Boolean(data.clientId?.trim() || data.leadId?.trim());
        }
        return Boolean(data.clientId?.trim());
      },
      {
        message: config.allowLeadSelection ? 'Lead or client is required' : 'Client is required',
        path: config.allowLeadSelection ? ['leadId'] : ['clientId'],
      }
    )
    .refine(
      (data) => {
        if (!data.issueDate || !data.dueDate) return true;
        return new Date(data.dueDate) >= new Date(data.issueDate);
      },
      {
        message: 'Due date must be on or after the issue date',
        path: ['dueDate'],
      }
    );

type FormValues = z.infer<ReturnType<typeof createSchema>>;
type ToastState = { message: string; variant: 'success' | 'error' };
type AssignableUserOption = { id: string; name: string | null; email: string | null };

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

const formatCurrency = (value: number) => currencyFormatter.format(Number.isFinite(value) ? value : 0);

const parseLocalDateInput = (value?: string) => {
  if (!value) return null;
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value;
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

function calculateNextRecurringDate(
  issueDateStr: string | undefined,
  interval: 'day' | 'week' | 'month' | 'quarter' | 'year' | undefined,
  dayOfMonth: number | undefined,
  dayOfWeek: number | undefined
): Date | null {
  if (!issueDateStr || !interval) return null;
  const base = parseLocalDateInput(issueDateStr);
  if (!base) return null;

  if (interval === 'day') {
    const next = new Date(base);
    next.setDate(base.getDate() + 1);
    return next;
  }

  if (interval === 'week') {
    const target = Math.min(Math.max(dayOfWeek ?? 1, 1), 7);
    const currentDow = base.getDay() === 0 ? 7 : base.getDay();
    let diff = target - currentDow;
    if (diff <= 0) diff += 7;
    const next = new Date(base);
    next.setDate(base.getDate() + diff);
    return next;
  }

  const monthsToAdd = interval === 'quarter' ? 3 : interval === 'year' ? 12 : 1;
  const next = new Date(base);
  next.setDate(1);
  next.setMonth(next.getMonth() + monthsToAdd);
  const requestedDay = Math.max(dayOfMonth ?? base.getDate(), 1);
  const daysInMonth = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
  next.setDate(Math.min(requestedDay, daysInMonth));
  return next;
}

export function DocumentEditor({ config }: { config: DocumentEditorConfig }) {
  const router = useRouter();
  const [clientOptions, setClientOptions] = useState<any[]>([]);
  const { clients: loadedClients, loading: clientsLoading, error: clientsError } = useClientOptions();
  const [leadOptions, setLeadOptions] = useState<any[]>([]);
  const { leads: loadedLeads, loading: leadsLoading, error: leadsError } = useLeadOptions(Boolean(config.allowLeadSelection));
  const [toast, setToast] = useState<ToastState | null>(null);
  const [isPending, startTransition] = useTransition();
  const [savingStatus, setSavingStatus] = useState<string | null>(null);
  const dueDateInputId = useId();
  const [planTier, setPlanTier] = useState<string | null>(null);
  const [planLoading, setPlanLoading] = useState(true);
  const [assignableUsers, setAssignableUsers] = useState<AssignableUserOption[]>([]);
  const [canAssignClients, setCanAssignClients] = useState(false);
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [showNewClient, setShowNewClient] = useState(false);
  const [addingClient, setAddingClient] = useState(false);
  const clientSelectionLocked = Boolean(config.lockClientSelection);
  const [proposalTargetType, setProposalTargetType] = useState<'client' | 'lead'>(
    config.allowLeadSelection && config.initialValues?.leadId ? 'lead' : 'client'
  );

  const defaultDates = useMemo(() => {
    const today = new Date();
    return {
      issueDate: format(today, 'yyyy-MM-dd'),
      dueDate: format(addMonths(today, 1), 'yyyy-MM-dd'),
    };
  }, []);
  const initialDueDate = config.initialValues?.dueDate ?? defaultDates.dueDate;
  const [dueEnabled, setDueEnabled] = useState(Boolean(initialDueDate));

  const defaultRecurringDay = useMemo(() => {
    const date = new Date(defaultDates.issueDate);
    return date.getDate();
  }, [defaultDates.issueDate]);

  const schema = useMemo(() => createSchema(config), [config]);

  const {
    control,
    register,
    getValues,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
    reset,
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      clientId: '',
      leadId: '',
      title: '',
      description: '',
      scope: '',
      issueDate: defaultDates.issueDate,
      dueDate: initialDueDate,
      validUntil: config.showValidUntil
        ? (() => {
            const date = new Date();
            date.setFullYear(date.getFullYear() + 1);
            return date.toISOString().split('T')[0];
          })()
        : '',
      notes: '',
      recurringEnabled: config.alwaysRecurring || false,
      stripeFeeResponsibility: 'default',
      recurringFeeResponsibility: 'business_absorbs',
      recurringInterval: 'month',
      recurringDayOfMonth: defaultRecurringDay,
      recurringDayOfWeek: 1,
      items: (config.type === 'invoice' || config.type === 'recurring-invoice') ? [] : [
        {
          description: '',
          quantity: 1,
          unitPrice: undefined,
          taxRate: 0,
          taxEnabled: false,
        },
      ],
    },
  });

  const supportsProducts = config.type === 'invoice' || config.type === 'recurring-invoice';
  const [products, setProducts] = useState<InvoiceProductOption[]>([]);
  const [productState, setProductState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [productRetry, setProductRetry] = useState(0);
  const [showProductPicker, setShowProductPicker] = useState(false);
  useEffect(() => {
    if (!supportsProducts) return;
    const controller = new AbortController();
    fetch('/api/invoice-products', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Unable to load products');
        return response.json() as Promise<InvoiceProductOption[]>;
      })
      .then((options) => { setProducts(options); setProductState('ready'); })
      .catch(() => { if (!controller.signal.aborted) setProductState('error'); });
    return () => controller.abort();
  }, [supportsProducts, productRetry]);

  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: 'items',
  });

  const handleAddClient = async (values: ClientFormValues) => {
    setAddingClient(true);
    try {
      const payload = {
        ...values,
        assignedToId: canAssignClients ? values.assignedToId ?? null : null,
        isLead: values.isLead,
      };
      const res = await fetch('/api/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const msg = await res.text();
        throw new Error(msg || 'Failed to create client');
      }
      const newClient = await res.json();
      const option = {
        id: newClient.id,
        companyName: newClient.companyName ?? '',
        contactName: newClient.contactName ?? '',
      };
      setClientOptions((prev) => [option, ...prev]);
      setValue('clientId', newClient.id, { shouldDirty: true, shouldTouch: true });
      setValue('leadId', '', { shouldDirty: true, shouldTouch: true });
      setProposalTargetType('client');
      setShowNewClient(false);
      setToast({ message: 'Client added successfully', variant: 'success' });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unable to add client';
      setToast({ message, variant: 'error' });
    } finally {
      setAddingClient(false);
    }
  };

  useEffect(() => {
    setClientOptions(loadedClients);
  }, [loadedClients]);

  useEffect(() => {
    setLeadOptions(loadedLeads);
  }, [loadedLeads]);

  useEffect(() => {
    if (!config.initialValues) return;
    reset({
      clientId: config.initialValues.clientId ?? '',
      leadId: config.initialValues.leadId ?? '',
      title: config.initialValues.title ?? '',
      description: config.initialValues.description ?? '',
      scope: config.initialValues.scope ?? '',
      issueDate: config.initialValues.issueDate ?? defaultDates.issueDate,
      dueDate: initialDueDate,
      validUntil: config.initialValues.validUntil ?? '',
      notes: config.initialValues.notes ?? '',
      recurringEnabled:
        config.initialValues.recurringEnabled ??
        (config.alwaysRecurring ? true : false),
      stripeFeeResponsibility: config.initialValues.stripeFeeResponsibility ?? config.initialValues.recurringFeeResponsibility ?? 'default',
      recurringFeeResponsibility:
        config.initialValues.recurringFeeResponsibility ?? 'business_absorbs',
      recurringInterval: config.initialValues.recurringInterval ?? 'month',
      recurringDayOfMonth: config.initialValues.recurringDayOfMonth ?? defaultRecurringDay,
      recurringDayOfWeek: config.initialValues.recurringDayOfWeek ?? 1,
      items:
        config.initialValues.items && config.initialValues.items.length > 0
          ? config.initialValues.items.map((item) => ({
              productId: item.productId ?? null,
              description: item.description ?? '',
              quantity: Number(item.quantity ?? 1) || 1,
              unitPrice: Number(item.unitPrice ?? 0) || 0,
              taxRate: Number(item.taxRate ?? 0) || 0,
              taxEnabled: config.enableTax ? Boolean(item.taxEnabled) : false,
            }))
          : (config.type === 'invoice' || config.type === 'recurring-invoice') ? [] : [
              {
                description: '',
                quantity: 1,
                unitPrice: 0,
                taxRate: 0,
                taxEnabled: false,
              },
            ],
    });
    setDueEnabled(Boolean(initialDueDate));
  }, [config.initialValues, config.alwaysRecurring, config.enableTax, config.type, defaultDates.issueDate, defaultRecurringDay, initialDueDate, reset]);

  useEffect(() => {
    if (!config.allowLeadSelection) return;
    setProposalTargetType(config.initialValues?.leadId ? 'lead' : 'client');
  }, [config.allowLeadSelection, config.initialValues?.leadId]);

  useEffect(() => {
    let isMounted = true;
    fetch('/api/auth/me', { credentials: 'include', cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) throw new Error('Failed to load plan');
        return res.json();
      })
      .then((data) => {
        if (!isMounted) return;
        setCurrentUser(data?.user ?? null);
        const tier = (data?.planTier ?? data?.user?.planTier ?? '').toUpperCase();
        setPlanTier(tier || null);
        const role = (data?.user?.role ?? '').toUpperCase();
        const elevated = role === 'OWNER' || role === 'ADMIN';
        setCanAssignClients(elevated);
        if (elevated) {
          fetch('/api/company/members')
            .then(async (res) => {
              if (!res.ok) throw new Error(await res.text());
              return res.json();
            })
            .then((payload) => {
              if (isMounted) setAssignableUsers(payload.members ?? []);
            })
            .catch(() => {
              if (isMounted) setAssignableUsers([]);
            });
        }
      })
      .catch(() => {
        if (isMounted) setPlanTier(null);
      })
      .finally(() => {
        if (isMounted) setPlanLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const watchedItems = useWatch({ control, name: 'items' });
  const watchedDueDate = useWatch({ control, name: 'dueDate' });
  const watchedNotes = useWatch({ control, name: 'notes' });
  const watchedTitle = useWatch({ control, name: 'title' });
  const watchedScope = useWatch({ control, name: 'scope' });
  const watchedDescription = useWatch({ control, name: 'description' });
  const watchedValidUntil = useWatch({ control, name: 'validUntil' });
  const recurringEnabledWatch = useWatch({ control, name: 'recurringEnabled' });
  const stripeFeeResponsibilityWatch = useWatch({ control, name: 'stripeFeeResponsibility' });
  const recurringIntervalWatch = useWatch({ control, name: 'recurringInterval' });
  const recurringDayOfMonthWatch = useWatch({ control, name: 'recurringDayOfMonth' });
  const recurringDayOfWeekWatch = useWatch({ control, name: 'recurringDayOfWeek' });
  const issueDateWatch = useWatch({ control, name: 'issueDate' });
  const recurringEnabledEffective = config.alwaysRecurring || Boolean(recurringEnabledWatch);

  const canUseRecurring = planTier === 'PRO' || planTier === 'PRO_TRIAL';
  const recurringAccessBlocked =
    !planLoading && !canUseRecurring && (config.alwaysRecurring || recurringEnabledEffective);

  const scheduleProductItem = recurringEnabledEffective
    ? (watchedItems ?? []).find(item => Boolean(item?.productId)) : undefined;
  const scheduleProductName = products.find(product => product.id === scheduleProductItem?.productId)?.name
    ?? scheduleProductItem?.description ?? 'Saved subscription product';
  // The saved invoice schedule remains authoritative when catalog settings change later.
  const selectedInterval = scheduleProductItem ? recurringIntervalWatch ?? 'month' : null;
  const billingCadence = {
    day: 'daily', week: 'weekly', month: 'monthly', quarter: 'quarterly', year: 'yearly',
  }[recurringIntervalWatch ?? 'month'];
  const billingAnchor = recurringIntervalWatch === 'day' ? null
    : recurringIntervalWatch === 'week'
      ? `On ${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][(recurringDayOfWeekWatch ?? 1) - 1]}`
      : `On day ${recurringDayOfMonthWatch ?? defaultRecurringDay} of the billing month`;
  const availableProducts = compatibleInvoiceProducts(products, recurringEnabledEffective, selectedInterval);
  const changeInvoiceType = (recurring: boolean) => {
    if (recurring === recurringEnabledEffective) return;
    if ((getValues('items') ?? []).some(item => item.productId)) {
      setToast({ message: 'Remove product lines or use Convert to line item before changing invoice type.', variant: 'error' });
      return;
    }
    setValue('recurringEnabled', recurring, { shouldDirty: true });
    setShowProductPicker(false);
  };
  const addProduct = (id: string) => {
    const product = availableProducts.find(option => option.id === id);
    if (!product) return;
    if (recurringEnabledEffective) {
      const interval = productInvoiceInterval(product);
      if (!interval) return;
      setValue('recurringInterval', interval, { shouldDirty: true });
    }
    const existingIndex = (getValues('items') ?? []).findIndex(item => item.productId === id);
    if (existingIndex >= 0) {
      setValue(`items.${existingIndex}.quantity`, getValues(`items.${existingIndex}.quantity`) + 1, { shouldDirty: true, shouldValidate: true });
    } else {
      const item = { ...productLineValues(product), quantity: 1, taxRate: 0, taxEnabled: false };
      const current = getValues('items');
      if (current.length === 1 && !current[0].productId && !current[0].description && !current[0].unitPrice) replace([item]);
      else append(item);
    }
    setShowProductPicker(false);
  };

  const nextRecurringPreview = useMemo(() => {
    if (!config.enableRecurring && !config.alwaysRecurring) return null;
    if (config.enableRecurring && !canUseRecurring) return null;
    if (!recurringEnabledEffective) return null;
    return calculateNextRecurringDate(
      issueDateWatch,
      recurringIntervalWatch ?? 'month',
      recurringDayOfMonthWatch ?? 1,
      recurringDayOfWeekWatch ?? 1
    );
  }, [
    config.enableRecurring,
    config.alwaysRecurring,
    canUseRecurring,
    recurringEnabledEffective,
    issueDateWatch,
    recurringIntervalWatch,
    recurringDayOfMonthWatch,
    recurringDayOfWeekWatch,
  ]);

  const formatPreviewDate = (date: Date | null) =>
    date?.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }) ?? '';

  const nextPreviewLabel = formatPreviewDate(nextRecurringPreview);
  const issueDateMin =
    config.initialValues?.issueDate && config.initialValues.issueDate < defaultDates.issueDate
      ? config.initialValues.issueDate
      : defaultDates.issueDate;
  const dueDateMin = issueDateWatch || issueDateMin;
  const sendStatus = config.type === 'proposal' || config.type === 'contract' ? 'SENT' : 'OPEN';

  type Totals = {
    subtotal: number;
    tax: number;
    total: number;
  };

  const summary = useMemo<Totals>(() => {
    const items = watchedItems ?? [];
    if (!items.length) {
      return { subtotal: 0, tax: 0, total: 0 };
    }
    return items.reduce<Totals>(
      (acc, item) => {
        const quantity = Number(item?.quantity) || 0;
        const unitPrice = Number(item?.unitPrice) || 0;
        const taxEnabled = config.enableTax ? !!item?.taxEnabled : false;
        const rate = taxEnabled ? Number(item?.taxRate) || 0 : 0;
        const lineSubtotal = quantity * unitPrice;
        const lineTax = lineSubtotal * (rate / 100);
        return {
          subtotal: acc.subtotal + lineSubtotal,
          tax: acc.tax + lineTax,
          total: acc.total + lineSubtotal + lineTax,
        };
      },
      { subtotal: 0, tax: 0, total: 0 }
    );
  }, [watchedItems, config.enableTax]);

  const triggerSubmit = (status: string) => {
    if (isPending || savingStatus) return;
    setSavingStatus(status);

    const onValid = async (values: FormValues) => {
      startTransition(() => {
        void (async () => {
          try {
          const result = await config.onSubmit(values, status);
          setToast({
            message: `${config.title} ${result.invoiceNumber || ''} ${status === 'DRAFT' ? 'saved without sending' : 'sent'} successfully`,
            variant: 'success',
          });
          setTimeout(() => {
            router.push(config.backHref);
          }, 800);
          } catch (error: any) {
            setToast({
              message: error?.message || 'Something went wrong',
              variant: 'error',
            });
            setSavingStatus(null);
          }
        })();
      });
    };

    const onInvalid = () => {
      setSavingStatus(null);
      const firstErrorMessage = (() => {
        const walk = (value: any): string | null => {
          if (!value) return null;
          if (typeof value.message === 'string' && value.message.trim()) return value.message.trim();
          if (Array.isArray(value)) {
            for (const entry of value) {
              const found = walk(entry);
              if (found) return found;
            }
            return null;
          }
          if (typeof value === 'object') {
            for (const key of Object.keys(value)) {
              const found = walk(value[key]);
              if (found) return found;
            }
          }
          return null;
        };
        return walk(errors);
      })();
      setToast({
        message: firstErrorMessage || 'Please fix the highlighted form errors and try again.',
        variant: 'error',
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    handleSubmit(onValid, onInvalid)();
  };

  const selectedClient = clientOptions.find((c) => c.id === getValues('clientId'));
  const selectedLead = leadOptions.find((lead) => lead.id === getValues('leadId'));
  const selectedProposalParty =
    proposalTargetType === 'lead'
      ? selectedLead ?? selectedClient
      : selectedClient ?? selectedLead;

  const companyForPreview = currentUser ? resolveInvoiceCompanyPreview(currentUser) : undefined;

  const clientForPreview = selectedProposalParty
    ? {
        name: selectedProposalParty.contactName || selectedProposalParty.companyName || 'Client',
        companyName: selectedProposalParty.companyName || undefined,
      }
    : undefined;

  const previewDocumentNumber =
    config.type === 'invoice' || config.type === 'recurring-invoice'
      ? config.initialValues?.invoiceNumber?.trim() || undefined
      : undefined;

  const lineItemsForPreview =
    watchedItems?.map((item) => {
      const quantity = Number(item?.quantity) || 0;
      const unitPrice = Number(item?.unitPrice) || 0;
      const taxEnabled = config.enableTax ? !!item?.taxEnabled : false;
      const rate = taxEnabled ? Number(item?.taxRate) || 0 : 0;
      const lineSubtotal = quantity * unitPrice;
      const lineTax = lineSubtotal * (rate / 100);
      return {
        description: item?.description || '',
        quantity,
        rate: unitPrice,
        amount: lineSubtotal + lineTax,
      };
    }) ?? [];

  const totalsForPreview = {
    subtotal: summary.subtotal,
    tax: summary.tax,
    total: summary.total,
  };

  const paymentMethodsForPreview = useMemo(() => {
    if (!currentUser) return undefined;
    return resolveInvoicePaymentMethods(currentUser, {
      applyStripeFeeOverride: resolveInvoiceFeeChoice(stripeFeeResponsibilityWatch ?? 'default', currentUser.company?.stripeFeeResponsibility) === 'client_pays',
    });
  }, [currentUser, stripeFeeResponsibilityWatch]);

  const recurringPaymentTermsForPreview = useMemo(() => {
    return getRecurringPaymentTerms({
      recurring: recurringEnabledEffective,
      recurringInterval: recurringIntervalWatch ?? 'month',
      recurringDayOfMonth: recurringDayOfMonthWatch ?? null,
      recurringDayOfWeek: recurringDayOfWeekWatch ?? null,
    });
  }, [
    recurringEnabledEffective,
    recurringIntervalWatch,
    recurringDayOfMonthWatch,
    recurringDayOfWeekWatch,
  ]);

  const billingSection = (config.enableRecurring || config.alwaysRecurring) && (
    <section className="space-y-3 rounded-2xl border border-zinc-200 bg-white/80 p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-500">
          Billing
        </p>
        {(config.enableRecurring || config.alwaysRecurring) &&
          !planLoading &&
          !canUseRecurring &&
          config.upgradeHref && (
          <Link
            href={config.upgradeHref}
            className="text-xs font-semibold text-purple-700 underline hover:text-purple-600"
          >
            Upgrade to Pro
          </Link>
        )}
      </div>
      <div className="space-y-3">
        {config.alwaysRecurring ? (
          <p className="text-sm font-semibold text-zinc-800">Recurring invoice</p>
        ) : (
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-zinc-800">Invoice type</legend>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm"><input type="radio" name="invoice-type" checked={!recurringEnabledEffective} disabled={config.alwaysRecurring} onChange={() => changeInvoiceType(false)} />One-time</label>
            <label className="flex items-center gap-2 text-sm"><input type="radio" name="invoice-type" checked={recurringEnabledEffective} disabled={!canUseRecurring && !recurringEnabledEffective} onChange={() => changeInvoiceType(true)} />Recurring</label>
          </div>
        </fieldset>
        )}
        <p className="text-xs text-zinc-500">{recurringEnabledEffective ? 'Create invoices on one shared schedule. Automatic payment is separate and requires the client to authorize a saved payment method.' : 'Bill once using one-time products or line items.'}</p>
        {recurringEnabledEffective && !recurringAccessBlocked && (
          <div className="space-y-3 rounded-2xl border border-dashed border-zinc-200 bg-zinc-50 p-4">
            {selectedInterval ? (
              <div className="space-y-1" role="status">
                <p className="text-sm font-semibold text-zinc-900">Bills {billingCadence} · Set by {scheduleProductName}</p>
                {billingAnchor && <p className="text-xs text-zinc-600">{billingAnchor}.</p>}
                <p className="text-xs text-zinc-600">All products and line items repeat on this schedule. Products with a different interval need a separate recurring invoice.</p>
              </div>
            ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-600">Interval</label>
                <select
                  {...register('recurringInterval')}
                  aria-label="Billing interval"
                  aria-readonly={Boolean(selectedInterval)}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                >
                  <option value="day">Day</option>
                  <option value="week">Week</option>
                  <option value="month">Month</option>
                  <option value="quarter">Quarter</option>
                  <option value="year">Year</option>
                </select>
              </div>
              {recurringIntervalWatch !== 'day' && (
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-zinc-600">
                    {recurringIntervalWatch === 'week' ? 'Day of week' : 'Day of month'}
                  </label>
                  {recurringIntervalWatch === 'week' ? (
                    <select
                      {...register('recurringDayOfWeek', { valueAsNumber: true })}
                      className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                    >
                      <option value={1}>Monday</option>
                      <option value={2}>Tuesday</option>
                      <option value={3}>Wednesday</option>
                      <option value={4}>Thursday</option>
                      <option value={5}>Friday</option>
                      <option value={6}>Saturday</option>
                      <option value={7}>Sunday</option>
                    </select>
                  ) : (
                    <select
                      {...register('recurringDayOfMonth', { valueAsNumber: true })}
                      className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                    >
                      {Array.from({ length: 31 }, (_, idx) => idx + 1).map((day) => (
                        <option key={day} value={day}>
                          {day}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}
            </div>
            )}
            {!selectedInterval && <p className="text-xs text-zinc-600">This schedule applies to every line item. Adding a subscription product will set the schedule from that product.</p>}
            {config.initialValues?.recurringEnabled ? (
              <p className="text-xs text-zinc-600">Future billing changes require the option below. A changed schedule starts from today when applied; other edits keep the current series schedule.</p>
            ) : nextRecurringPreview && (
              <p className="text-xs text-zinc-600">Next invoice: {nextPreviewLabel}</p>
            )}
          </div>
        )}
      </div>
    </section>
  );

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10 sm:px-8 lg:px-10">
      <div className="mx-auto max-w-6xl">
        {toast && (
          <div
            className={`fixed right-6 top-6 z-50 rounded-lg px-4 py-3 text-sm font-medium text-white shadow-lg ${
              toast.variant === 'success' ? 'bg-emerald-500' : 'bg-rose-500'
            }`}
          >
            {toast.message}
          </div>
        )}

        <div className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
              <h1 className="text-3xl font-semibold text-gray-900">{config.title}</h1>
              {config.subtitle && <p className="text-sm text-gray-500">{config.subtitle}</p>}
            </div>
            <Link
              href={config.backHref}
              className="inline-flex items-center justify-center rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-800 shadow-sm transition hover:border-zinc-300 hover:bg-zinc-50"
            >
              ← Back
            </Link>
          </div>

          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.4fr),minmax(0,1fr)] lg:items-start">
            <form className="space-y-10 rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
              <section className="grid gap-6 lg:grid-cols-2">
                <div className="space-y-2">
                  {config.allowLeadSelection && (
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-zinc-700">Proposal For</p>
                      <div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-50 p-1">
                        <button
                          type="button"
                          onClick={() => {
                            setProposalTargetType('lead');
                            setValue('clientId', '', { shouldDirty: true, shouldTouch: true });
                          }}
                          className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                            proposalTargetType === 'lead'
                              ? 'bg-white text-zinc-900 shadow-sm'
                              : 'text-zinc-500 hover:text-zinc-800'
                          }`}
                        >
                          Lead
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setProposalTargetType('client');
                            setValue('leadId', '', { shouldDirty: true, shouldTouch: true });
                          }}
                          className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                            proposalTargetType === 'client'
                              ? 'bg-white text-zinc-900 shadow-sm'
                              : 'text-zinc-500 hover:text-zinc-800'
                          }`}
                        >
                          Client
                        </button>
                      </div>
                    </div>
                  )}
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:gap-3">
                    <div className="flex-1">
                      {config.allowLeadSelection && proposalTargetType === 'lead' ? (
                        <>
                          <ClientSelect
                            value={watch('leadId') ?? ''}
                            onChange={(value) => {
                              setValue('leadId', value, { shouldDirty: true, shouldTouch: true });
                              setValue('clientId', '', { shouldDirty: true, shouldTouch: true });
                            }}
                            clients={leadOptions}
                            loading={leadsLoading}
                            disabled={clientSelectionLocked}
                            label="Lead"
                            placeholder="Select a lead"
                            unnamedLabel="Unnamed lead"
                            required
                          />
                          {leadsError && <p className="text-xs text-rose-500">{leadsError}</p>}
                        </>
                      ) : (
                        <>
                          <ClientSelect
                            value={watch('clientId') ?? ''}
                            onChange={(value) => {
                              setValue('clientId', value, { shouldDirty: true, shouldTouch: true });
                              if (config.allowLeadSelection) {
                                setValue('leadId', '', { shouldDirty: true, shouldTouch: true });
                              }
                            }}
                            clients={clientOptions}
                            loading={clientsLoading}
                            disabled={clientSelectionLocked}
                            label="Client"
                            required
                          />
                          {clientsError && <p className="text-xs text-rose-500">{clientsError}</p>}
                        </>
                      )}
                    </div>
                    {(!config.allowLeadSelection || proposalTargetType === 'client') && (
                      <button
                        type="button"
                        onClick={() => setShowNewClient(true)}
                        disabled={clientSelectionLocked}
                        className="inline-flex items-center justify-center rounded-lg bg-brand-primary-600 px-6 py-2 text-sm font-semibold text-[var(--color-brand-contrast)] shadow-sm hover:bg-brand-primary-700 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        + Add New Client
                      </button>
                    )}
                  </div>
                  {clientSelectionLocked && (
                    <p className="text-xs text-zinc-500">Client cannot be changed after invoice creation.</p>
                  )}
                  {(errors.clientId || errors.leadId) && (
                    <p className="text-xs text-rose-500">
                      {errors.clientId?.message || errors.leadId?.message}
                    </p>
                  )}

                  {config.showTitle && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-zinc-700">
                        Title <span className="text-xs text-zinc-500">(optional)</span>
                      </label>
                      <input
                        type="text"
                        {...register('title')}
                        maxLength={200}
                        className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                        placeholder="Project title or description"
                      />
                      {errors.title && <p className="text-xs text-rose-500">{errors.title.message}</p>}
                    </div>
                  )}

                  {config.showDescription && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-zinc-700">Description</label>
                      <textarea
                        {...register('description')}
                        rows={3}
                        className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                        placeholder="Brief overview"
                      />
                    </div>
                  )}

                  {config.showScope && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-zinc-700">Scope of Work</label>
                      <textarea
                        {...register('scope')}
                        rows={5}
                        className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                        placeholder="Deliverables, timeline, etc."
                      />
                    </div>
                  )}
                </div>

                <div className="grid gap-6 sm:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-zinc-700">Issue Date</label>
                    <input
                      type="date"
                      {...register('issueDate')}
                      min={issueDateMin}
                      className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                    />
                    {errors.issueDate && <p className="text-xs text-rose-500">{errors.issueDate.message}</p>}
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm font-medium text-zinc-700">
                      {config.showValidUntil || dueEnabled ? (
                        <label htmlFor={dueDateInputId}>{config.showValidUntil ? 'Valid Until' : 'Due Date'}</label>
                      ) : (
                        <span>Due Date</span>
                      )}
                      {!config.showValidUntil && (
                        <>
                          {dueEnabled ? (
                            <button
                              type="button"
                              onClick={() => {
                                setDueEnabled(false);
                                setValue('dueDate', '', { shouldDirty: true, shouldValidate: true });
                              }}
                              className="text-xs font-medium text-zinc-600 hover:text-zinc-900 hover:underline"
                            >
                              Remove due date
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setDueEnabled(true);
                                const issueDate = parseLocalDateInput(dueDateMin);
                                const nextDueDate = issueDate ? format(addMonths(issueDate, 1), 'yyyy-MM-dd') : defaultDates.dueDate;
                                setValue('dueDate', nextDueDate, { shouldDirty: true, shouldValidate: true });
                              }}
                              className="text-xs font-medium text-purple-600 hover:text-purple-700"
                            >
                              Set due date
                            </button>
                          )}
                        </>
                      )}
                    </div>
                    {config.showValidUntil ? (
                      <input
                        type="date"
                        id={dueDateInputId}
                        {...register('validUntil')}
                        className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                      />
                    ) : dueEnabled ? (
                      <input
                        type="date"
                        id={dueDateInputId}
                        {...register('dueDate')}
                        defaultValue={watchedDueDate}
                        min={dueDateMin}
                        className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                      />
                    ) : (
                      <div className="w-full rounded-xl border border-dashed border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-500">
                        No due date set
                      </div>
                    )}
                    {errors.dueDate && <p className="text-xs text-rose-500">{errors.dueDate.message}</p>}
                  </div>
                </div>
              </section>

              {!config.alwaysRecurring && billingSection}

              {/* Line Items Section */}
              <section className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-zinc-900">Line Items</h2>
                    <p className="text-sm text-zinc-500">Add your billable work, quantities, and pricing.</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                  {supportsProducts && productState === 'ready' && availableProducts.length > 0 && (
                    <button type="button" onClick={() => setShowProductPicker(value => !value)} className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-800 transition hover:border-zinc-300 hover:bg-zinc-50"><Plus className="h-4 w-4" aria-hidden="true" />Add product</button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      append({
                        description: '',
                        quantity: 1,
                        unitPrice: 0,
                        taxRate: 0,
                        taxEnabled: false,
                      })
                    }
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-800 shadow-sm transition hover:border-zinc-300 hover:bg-zinc-50"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    {supportsProducts ? 'Add line item' : 'Add Item'}
                  </button>
                  </div>
                </div>

                {supportsProducts && showProductPicker && availableProducts.length > 0 && (
                  <div className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                    <label htmlFor="add-invoice-product" className="text-sm font-medium text-zinc-700">Choose a product</label>
                    <select id="add-invoice-product" value="" onChange={event => addProduct(event.target.value)} className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm">
                      <option value="">Choose a product...</option>
                      {availableProducts.map(product => <option key={product.id} value={product.id}>{product.name} - {formatCurrency(product.unitAmount / 100)}{recurringEnabledEffective ? ` / ${productInvoiceInterval(product)}` : ''}</option>)}
                    </select>
                  </div>
                )}
                {supportsProducts && productState === 'error' && <p role="alert" className="text-xs text-rose-600">Unable to load products. You can add line items. <button type="button" className="underline" onClick={() => { setProductState('loading'); setProductRetry(value => value + 1); }}>Retry</button></p>}
                {config.initialValues?.recurringEnabled && (
                  <label className="flex items-center gap-2 text-sm text-zinc-700">
                    <input type="checkbox" {...register('applyToRecurring')} />
                    Apply these invoice settings to future recurring invoices
                  </label>
                )}
                {supportsProducts && fields.length === 0 && (
                  <p className="rounded-2xl border border-dashed border-zinc-200 px-4 py-6 text-center text-sm text-zinc-500">
                    Add a line item{availableProducts.length > 0 ? ' or choose a product' : ''} to get started.
                  </p>
                )}
                {errors.items && typeof (errors.items.message ?? errors.items.root?.message) === 'string' && (
                  <p role="alert" className="text-sm text-rose-600">{errors.items.message ?? errors.items.root?.message}</p>
                )}
                <div className="space-y-4">
                  {fields.map((field, index) => {
                    const item = watchedItems?.[index];
                    const itemErrors = Array.isArray(errors.items) ? errors.items[index] : undefined;
                    const quantity = Number(item?.quantity) || 0;
                    const unitPrice = Number(item?.unitPrice) || 0;
                    const taxEnabled = config.enableTax ? !!item?.taxEnabled : false;
                    const taxRate = taxEnabled ? Number(item?.taxRate) || 0 : 0;
                    const lineSubtotal = quantity * unitPrice;
                    const lineTax = lineSubtotal * (taxRate / 100);
                    const lineTotal = lineSubtotal + lineTax;
                    const taxEnabledField = config.enableTax
                      ? register(`items.${index}.taxEnabled` as const, {
                          onChange: (e) => {
                            if (!e.target.checked) setValue(`items.${index}.taxRate`, 0);
                          },
                        })
                      : undefined;

                    return (
                      <div
                        key={field.id}
                        className="space-y-4 rounded-2xl border border-zinc-200 p-4 shadow-sm"
                      >
                        {supportsProducts && (
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-zinc-700">{item?.productId ? `Product: ${products.find(product => product.id === item.productId)?.name ?? 'Saved product'}` : 'Line item'}</span>
                            {item?.productId && <button type="button" className="text-xs font-medium text-brand-primary-600" onClick={() => setValue(`items.${index}.productId`, null, { shouldDirty: true })}>Convert to line item</button>}
                          </div>
                        )}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-3">
                            <label className="flex items-center gap-2 text-sm font-medium text-zinc-700">
                              <GripVertical className="h-4 w-4 text-zinc-400" aria-hidden="true" />
                              Description
                            </label>
                            {config.enableTax && taxEnabledField && (
                              <label className="flex items-center gap-2 text-xs font-medium text-zinc-700">
                                <input
                                  type="checkbox"
                                  {...taxEnabledField}
                                  defaultChecked={taxEnabled}
                                  className="h-4 w-4 rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500"
                                />
                                Enable Tax
                              </label>
                            )}
                          </div>
                          <textarea
                            rows={3}
                            {...register(`items.${index}.description` as const)}
                            aria-label={`Description ${index + 1}`}
                            readOnly={supportsProducts && Boolean(item?.productId)}
                            defaultValue={field.description}
                            className="w-full resize-y rounded-xl border border-zinc-200 px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                            placeholder="Service, product, consultation, etc."
                          />
                          {itemErrors?.description && (
                            <p className="text-xs text-rose-500">{itemErrors.description.message}</p>
                          )}
                        </div>

                        <div className={`grid gap-4 ${config.enableTax ? 'md:grid-cols-4' : 'md:grid-cols-3'}`}>
                          <div className="space-y-2">
                            <label className="text-sm font-medium text-zinc-700">Quantity</label>
                            <div className="flex items-center gap-2">
                            {supportsProducts && item?.productId && <button type="button" aria-label={`Decrease quantity ${index + 1}`} disabled={quantity <= 1} onClick={() => setValue(`items.${index}.quantity`, Math.max(1, quantity - 1), { shouldDirty: true, shouldValidate: true })} className="rounded-lg border px-3 py-2 disabled:opacity-40">&minus;</button>}
                            <input
                              type="number"
                              aria-label={`Quantity ${index + 1}`}
                              min={1}
                              step={1}
                              {...register(`items.${index}.quantity` as const, { valueAsNumber: true })}
                              defaultValue={field.quantity ?? ''}
                              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                            />
                            {supportsProducts && item?.productId && <button type="button" aria-label={`Increase quantity ${index + 1}`} onClick={() => setValue(`items.${index}.quantity`, Math.max(1, quantity) + 1, { shouldDirty: true, shouldValidate: true })} className="rounded-lg border px-3 py-2">+</button>}
                            </div>
                            {itemErrors?.quantity && (
                              <p className="text-xs text-rose-500">{itemErrors.quantity.message}</p>
                            )}
                          </div>

                          <div className="space-y-2">
                            <label className="text-sm font-medium text-zinc-700">Unit Price</label>
                            <input
                              type="number"
                              min={0}
                              step="0.01"
                              {...register(`items.${index}.unitPrice` as const, { valueAsNumber: true })}
                              aria-label={`Unit price ${index + 1}`}
                              readOnly={supportsProducts && Boolean(item?.productId)}
                              defaultValue={field.unitPrice ?? ''}
                              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                            />
                            {itemErrors?.unitPrice && (
                              <p className="text-xs text-rose-500">{itemErrors.unitPrice.message}</p>
                            )}
                          </div>

                          {config.enableTax && (
                            <div className="space-y-2">
                              <label className="text-sm font-medium text-zinc-700">Tax Rate (%)</label>
                              {taxEnabled ? (
                                <input
                                  type="number"
                                  step="0.01"
                                  min={0}
                                  {...register(`items.${index}.taxRate` as const, { valueAsNumber: true })}
                                  defaultValue={field.taxRate ?? ''}
                                  className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                                />
                              ) : (
                                <div className="w-full rounded-xl border border-dashed border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-500">
                                  Tax disabled
                                </div>
                              )}
                            </div>
                          )}

                          <div className="space-y-2">
                            <label className="text-sm font-medium text-zinc-700">Total</label>
                            <div className="flex h-11 items-center rounded-xl border border-dashed border-zinc-200 bg-zinc-50 px-3 text-sm font-semibold text-zinc-900">
                              {formatCurrency(lineTotal)}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2">
                          <span className="text-sm text-zinc-500">Subtotal: {formatCurrency(lineSubtotal)}</span>
                          {(fields.length > 1 || supportsProducts) && (
                            <button
                              type="button"
                              onClick={() => remove(index)}
                              className="text-sm font-medium text-rose-500 hover:text-rose-600"
                            >
                              {item?.productId ? 'Remove product' : 'Remove'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {config.alwaysRecurring && billingSection}

              {(config.type === 'invoice' || config.type === 'recurring-invoice') && (
                <section className="space-y-3 rounded-2xl border border-zinc-200 bg-white/80 p-5 shadow-sm">
                  <label htmlFor="invoice-stripe-fees" className="text-sm font-semibold text-zinc-800">Stripe Processing Fees</label>
                  <select id="invoice-stripe-fees" {...register('stripeFeeResponsibility')} className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900">
                    <option value="default">Use business default{currentUser ? ` (${currentUser.company?.stripeFeeResponsibility === 'client_pays' ? 'Client pays fees' : 'Business absorbs fees'})` : ''}</option>
                    <option value="business_absorbs">Business absorbs Stripe fees</option>
                    <option value="client_pays">Client pays Stripe fees</option>
                  </select>
                  <p className="text-xs text-zinc-500">The business default is copied when you save. Choose an override for this invoice; changing the business default later will not change saved invoices.</p>
                  {recurringEnabledEffective && <p className="text-xs text-zinc-500">A new recurring series uses this choice for future invoices too.</p>}
                </section>
              )}

              {/* Notes and Totals */}
              <section className="grid gap-6 lg:grid-cols-[2fr,1fr]">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-700">Notes</label>
                  <textarea
                    rows={5}
                    {...register('notes')}
                    className="w-full rounded-2xl border border-zinc-200 px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                    placeholder="Terms, payment instructions, or additional information"
                  />
                  {errors.notes && <p className="text-xs text-rose-500">{errors.notes.message}</p>}
                </div>

                <div className="space-y-4 rounded-2xl border border-zinc-200 bg-zinc-50 p-5">
                  <div className="flex items-center justify-between text-sm text-zinc-600">
                    <span>Subtotal</span>
                    <span className="font-medium text-zinc-900">{formatCurrency(summary.subtotal)}</span>
                  </div>
                  {config.enableTax && (
                    <div className="flex items-center justify-between text-sm text-zinc-600">
                      <span>Tax</span>
                      <span className="font-medium text-zinc-900">{formatCurrency(summary.tax)}</span>
                    </div>
                  )}
                  <div className="border-t border-dashed border-zinc-200 pt-4">
                    <div className="flex items-center justify-between text-base font-semibold text-zinc-900">
                      <span>Total</span>
                      <span>{formatCurrency(summary.total)}</span>
                    </div>
                  </div>
                </div>
              </section>

            </form>

            {/* Preview */}
            <div className="sticky top-8">
              <DocumentPreview
                type={config.type === 'contract' ? 'contract' : config.type === 'proposal' ? 'proposal' : 'invoice'}
                company={companyForPreview}
                client={clientForPreview}
                lineItems={lineItemsForPreview}
                totals={totalsForPreview}
                paymentMethods={config.type === 'invoice' || config.type === 'recurring-invoice' ? paymentMethodsForPreview : undefined}
                showPoweredByClientWave={planTier === 'FREE'}
                documentNumber={previewDocumentNumber}
                issueDate={issueDateWatch ? parseLocalDateInput(issueDateWatch) ?? undefined : undefined}
                dueDate={
                  config.showValidUntil && watchedValidUntil
                    ? parseLocalDateInput(watchedValidUntil) ?? undefined
                    : watchedDueDate
                    ? parseLocalDateInput(watchedDueDate) ?? undefined
                    : undefined
                }
                paymentTerms={watchedNotes || undefined}
                recurringPaymentTerms={recurringPaymentTermsForPreview}
                notes={
                  config.type === 'invoice' || config.type === 'recurring-invoice'
                    ? watchedNotes || undefined
                    : watchedScope || undefined
                }
                proposalTitle={watchedTitle || undefined}
                proposalDescription={watchedDescription || undefined}
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col gap-3 border-t border-zinc-100 pt-2 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                disabled={isPending || savingStatus !== null || recurringAccessBlocked}
                onClick={() => triggerSubmit('DRAFT')}
                className="inline-flex items-center justify-center rounded-lg bg-brand-primary-600 px-6 py-3 text-sm font-semibold text-[var(--color-brand-contrast)] shadow-sm transition hover:bg-brand-primary-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {savingStatus === 'DRAFT' ? 'Saving...' : 'Save Without Sending'}
              </button>
            <div className="flex flex-col gap-3 sm:flex-row">
            
              <button
                type="button"
                disabled={isPending || savingStatus !== null || recurringAccessBlocked}
                onClick={() => triggerSubmit(config.type === 'proposal' || config.type === 'contract' ? 'SENT' : 'OPEN')}
                className="inline-flex items-center justify-center rounded-lg bg-brand-primary-600 px-6 py-3 text-sm font-semibold text-[var(--color-brand-contrast)] shadow-sm transition hover:bg-brand-primary-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {savingStatus === sendStatus
                  ? 'Sending...'
                  : config.type === 'invoice' || config.type === 'recurring-invoice'
                    ? 'Send Invoice'
                    : 'Save & Send'}
              </button>
            </div>
          </div>

          {/* Add Client Modal */}
          {showNewClient && (
            <div className="fixed inset-0 z-50 flex items-start md:items-center justify-center bg-black/30 px-4 py-6">
              <div className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl max-h-[calc(100vh-2rem)] overflow-y-auto">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-zinc-900">Create Client</h3>
                  <button
                    type="button"
                    className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-500 hover:text-zinc-700"
                    onClick={() => setShowNewClient(false)}
                  >
                    Close
                  </button>
                </div>
                <ClientForm
                  onSubmit={handleAddClient}
                  onCancel={() => setShowNewClient(false)}
                  submitLabel="Create client"
                  submitting={addingClient}
                  assignableUsers={assignableUsers}
                  canAssign={canAssignClients}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
