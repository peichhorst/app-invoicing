type InvoiceLineLike = {
  quantity?: unknown;
  unitPrice?: unknown;
  taxRate?: unknown;
  total?: unknown;
};

type InvoiceLike = {
  subTotal?: unknown;
  taxAmount?: unknown;
  total?: unknown;
  items?: InvoiceLineLike[] | null;
};

const toFiniteNumber = (value: unknown): number | null => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const roundCurrency = (value: number): number => Number(value.toFixed(2));

/**
 * Use persisted line totals when present so invoice displays match stored billing data.
 */
export function getInvoiceLineDisplayAmount(item: InvoiceLineLike): number {
  const quantity = toFiniteNumber(item.quantity) ?? 0;
  const unitPrice = toFiniteNumber(item.unitPrice) ?? 0;
  const taxRate = toFiniteNumber(item.taxRate) ?? 0;
  if (quantity > 0 && unitPrice >= 0) {
    const lineSubtotal = quantity * unitPrice;
    const lineTax = lineSubtotal * (taxRate / 100);
    return roundCurrency(lineSubtotal + lineTax);
  }

  const storedTotal = toFiniteNumber(item.total);
  if (storedTotal !== null) {
    return roundCurrency(storedTotal);
  }

  const lineSubtotal = quantity * unitPrice;
  const lineTax = lineSubtotal * (taxRate / 100);
  return roundCurrency(lineSubtotal + lineTax);
}

/**
 * Prefer persisted invoice totals and fall back to reconstructed values for legacy/incomplete rows.
 */
export function getInvoiceDisplayTotals(invoice: InvoiceLike): {
  subtotal: number;
  tax: number;
  total: number;
} {
  const items = Array.isArray(invoice.items) ? invoice.items : [];
  const hasUsableItems = items.length > 0;
  const reconstructedSubtotal = roundCurrency(
    items.reduce((sum, item) => {
      const quantity = toFiniteNumber(item.quantity) ?? 0;
      const unitPrice = toFiniteNumber(item.unitPrice) ?? 0;
      return sum + quantity * unitPrice;
    }, 0),
  );
  const reconstructedTotal = roundCurrency(items.reduce((sum, item) => sum + getInvoiceLineDisplayAmount(item), 0));

  const storedSubtotal = toFiniteNumber(invoice.subTotal);
  const storedTax = toFiniteNumber(invoice.taxAmount);
  const storedTotal = toFiniteNumber(invoice.total);

  const subtotal = roundCurrency(hasUsableItems ? reconstructedSubtotal : (storedSubtotal ?? reconstructedSubtotal));
  const total = roundCurrency(hasUsableItems ? reconstructedTotal : (storedTotal ?? reconstructedTotal));
  const derivedTax = roundCurrency(Math.max(0, total - subtotal));
  const tax = roundCurrency(hasUsableItems ? derivedTax : (storedTax ?? derivedTax));

  return { subtotal, tax, total };
}
