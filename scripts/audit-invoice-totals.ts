import { Prisma } from '@prisma/client';
import prisma from '../src/lib/prisma';

type DriftRow = {
  invoiceId: string;
  invoiceNumber: string | null;
  storedSubtotal: number;
  expectedSubtotal: number;
  storedTax: number;
  expectedTax: number;
  storedTotal: number;
  expectedTotal: number;
  itemCount: bigint | number;
};

const HELP_TEXT = `
Usage:
  pnpm exec tsx scripts/audit-invoice-totals.ts
  pnpm exec tsx scripts/audit-invoice-totals.ts --fix
  pnpm exec tsx scripts/audit-invoice-totals.ts --json

Options:
  --fix   Recalculate mismatched invoice header totals from InvoiceItem rows.
  --json  Print machine-readable JSON instead of human-readable text.
  --help  Show this help text.
`.trim();

const hasFlag = (flag: string) => process.argv.slice(2).includes(flag);
const asNumber = (value: number | bigint) => (typeof value === 'bigint' ? Number(value) : value);

const DRIFT_QUERY = Prisma.sql`
  WITH invoice_item_totals AS (
    SELECT
      ii."invoiceId" AS "invoiceId",
      COUNT(*)::bigint AS "itemCount",
      COALESCE(ROUND(SUM((ii."quantity" * ii."unitPrice"))::numeric, 2), 0)::double precision AS "expectedSubtotal",
      COALESCE(
        ROUND(
          SUM(((ii."quantity" * ii."unitPrice") * COALESCE(ii."taxRate", 0) / 100.0))::numeric,
          2
        ),
        0
      )::double precision AS "expectedTax"
    FROM "InvoiceItem" ii
    GROUP BY ii."invoiceId"
  )
  SELECT
    i."id" AS "invoiceId",
    i."invoiceNumber" AS "invoiceNumber",
    COALESCE(i."subTotal", 0)::double precision AS "storedSubtotal",
    t."expectedSubtotal" AS "expectedSubtotal",
    COALESCE(i."taxAmount", 0)::double precision AS "storedTax",
    t."expectedTax" AS "expectedTax",
    COALESCE(i."total", 0)::double precision AS "storedTotal",
    ROUND((t."expectedSubtotal" + t."expectedTax")::numeric, 2)::double precision AS "expectedTotal",
    t."itemCount" AS "itemCount"
  FROM "Invoice" i
  INNER JOIN invoice_item_totals t
    ON t."invoiceId" = i."id"
  WHERE
    ABS(COALESCE(i."subTotal", 0) - t."expectedSubtotal") > 0.000001
    OR ABS(COALESCE(i."taxAmount", 0) - t."expectedTax") > 0.000001
    OR ABS(COALESCE(i."total", 0) - ROUND((t."expectedSubtotal" + t."expectedTax")::numeric, 2)::double precision) > 0.000001
  ORDER BY i."updatedAt" DESC, i."invoiceNumber" DESC
`;

async function getDriftRows() {
  const db = prisma as unknown as {
    $queryRaw<T>(query: Prisma.Sql): Promise<T>;
  };
  return db.$queryRaw<DriftRow[]>(DRIFT_QUERY);
}

async function repairInvoices(invoiceIds: string[]) {
  if (!invoiceIds.length) return;

  const db = prisma as unknown as {
    $executeRaw(query: Prisma.Sql): Promise<number>;
  };

  for (const invoiceId of invoiceIds) {
    await db.$executeRaw(
      Prisma.sql`SELECT set_invoice_totals_from_items(${invoiceId})`,
    );
  }
}

async function main() {
  if (hasFlag('--help')) {
    console.log(HELP_TEXT);
    return;
  }

  const json = hasFlag('--json');
  const fix = hasFlag('--fix');

  let rows = await getDriftRows();

  if (fix && rows.length > 0) {
    await repairInvoices(rows.map((row) => row.invoiceId));
    rows = await getDriftRows();
  }

  const summary = {
    mismatchedInvoices: rows.length,
    totalItemRowsAcrossMismatches: rows.reduce((sum, row) => sum + asNumber(row.itemCount), 0),
    fixed: fix,
  };

  if (json) {
    console.log(
      JSON.stringify(
        {
          summary,
          invoices: rows.map((row) => ({
            ...row,
            itemCount: asNumber(row.itemCount),
          })),
        },
        null,
        2,
      ),
    );
  } else if (rows.length === 0) {
    console.log(
      fix
        ? 'Invoice totals audit passed after repair. No remaining header/item mismatches found.'
        : 'Invoice totals audit passed. No header/item mismatches found.',
    );
  } else {
    console.log(`Found ${rows.length} invoice total mismatch(es).`);
    for (const row of rows) {
      console.log(
        [
          `- Invoice ${row.invoiceNumber ?? row.invoiceId}`,
          `stored total ${row.storedTotal.toFixed(2)}`,
          `expected ${row.expectedTotal.toFixed(2)}`,
          `items ${asNumber(row.itemCount)}`,
        ].join(' | '),
      );
    }
    if (!fix) {
      console.log('Re-run with --fix to recalculate invoice header totals from invoice items.');
    }
  }

  if (rows.length > 0 && !fix) {
    process.exitCode = 1;
  }
}

main()
  .catch((error) => {
    console.error('Invoice totals audit failed.');
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect().catch(() => undefined);
  });
