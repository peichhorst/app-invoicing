-- Default recurring invoices to business-absorbed fees while allowing per-series override.
ALTER TABLE "RecurringInvoice"
ADD COLUMN "stripeFeeResponsibility" "StripeFeeResponsibility" NOT NULL DEFAULT 'business_absorbs';
