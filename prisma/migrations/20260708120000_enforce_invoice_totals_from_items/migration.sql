CREATE OR REPLACE FUNCTION set_invoice_totals_from_items(target_invoice_id TEXT)
RETURNS VOID
LANGUAGE plpgsql
AS $$
DECLARE
  computed_subtotal DOUBLE PRECISION := 0;
  computed_tax DOUBLE PRECISION := 0;
  computed_total DOUBLE PRECISION := 0;
BEGIN
  IF target_invoice_id IS NULL THEN
    RETURN;
  END IF;

  SELECT
    COALESCE(ROUND(SUM(("quantity" * "unitPrice"))::numeric, 2), 0)::double precision,
    COALESCE(ROUND(SUM((("quantity" * "unitPrice") * COALESCE("taxRate", 0) / 100.0))::numeric, 2), 0)::double precision
  INTO computed_subtotal, computed_tax
  FROM "InvoiceItem"
  WHERE "invoiceId" = target_invoice_id;

  computed_total := ROUND((computed_subtotal + computed_tax)::numeric, 2)::double precision;

  UPDATE "Invoice"
  SET
    "subTotal" = computed_subtotal,
    "taxAmount" = computed_tax,
    "total" = computed_total
  WHERE "id" = target_invoice_id
    AND (
      ABS(COALESCE("subTotal", 0) - computed_subtotal) > 0.000001
      OR ABS(COALESCE("taxAmount", 0) - computed_tax) > 0.000001
      OR ABS(COALESCE("total", 0) - computed_total) > 0.000001
    );
END;
$$;

CREATE OR REPLACE FUNCTION sync_invoice_totals_from_invoice_item()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM set_invoice_totals_from_items(OLD."invoiceId");
    RETURN OLD;
  END IF;

  IF TG_OP = 'UPDATE' AND NEW."invoiceId" IS DISTINCT FROM OLD."invoiceId" THEN
    PERFORM set_invoice_totals_from_items(OLD."invoiceId");
  END IF;

  PERFORM set_invoice_totals_from_items(NEW."invoiceId");
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION guard_invoice_cached_totals()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  computed_subtotal DOUBLE PRECISION := 0;
  computed_tax DOUBLE PRECISION := 0;
BEGIN
  IF NEW."id" IS NULL THEN
    RETURN NEW;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM "InvoiceItem"
    WHERE "invoiceId" = NEW."id"
  ) THEN
    SELECT
      COALESCE(ROUND(SUM(("quantity" * "unitPrice"))::numeric, 2), 0)::double precision,
      COALESCE(ROUND(SUM((("quantity" * "unitPrice") * COALESCE("taxRate", 0) / 100.0))::numeric, 2), 0)::double precision
    INTO computed_subtotal, computed_tax
    FROM "InvoiceItem"
    WHERE "invoiceId" = NEW."id";

    NEW."subTotal" := computed_subtotal;
    NEW."taxAmount" := computed_tax;
    NEW."total" := ROUND((computed_subtotal + computed_tax)::numeric, 2)::double precision;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS invoice_item_sync_invoice_totals_trigger ON "InvoiceItem";
CREATE TRIGGER invoice_item_sync_invoice_totals_trigger
AFTER INSERT OR UPDATE OR DELETE ON "InvoiceItem"
FOR EACH ROW
EXECUTE FUNCTION sync_invoice_totals_from_invoice_item();

DROP TRIGGER IF EXISTS invoice_guard_cached_totals_trigger ON "Invoice";
CREATE TRIGGER invoice_guard_cached_totals_trigger
BEFORE UPDATE OF "subTotal", "taxAmount", "total" ON "Invoice"
FOR EACH ROW
EXECUTE FUNCTION guard_invoice_cached_totals();

DO $$
DECLARE
  invoice_row RECORD;
BEGIN
  FOR invoice_row IN
    SELECT DISTINCT "invoiceId" AS id
    FROM "InvoiceItem"
    WHERE "invoiceId" IS NOT NULL
  LOOP
    PERFORM set_invoice_totals_from_items(invoice_row.id);
  END LOOP;
END;
$$;
