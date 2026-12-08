ALTER TABLE "Invoice" ADD COLUMN "stripeFeeResponsibility" "StripeFeeResponsibility";

-- Freeze the fee mode used by checkout today; invoice balances and statuses are unchanged.
UPDATE "Invoice" AS invoice
SET "stripeFeeResponsibility" = COALESCE(
  (SELECT series."stripeFeeResponsibility" FROM "RecurringInvoice" AS series WHERE series.id = invoice."recurringParentId"),
  (SELECT company."stripeFeeResponsibility" FROM "User" AS owner JOIN "Company" AS company ON company.id = owner."companyId" WHERE owner.id = invoice."userId"),
  'business_absorbs'::"StripeFeeResponsibility"
)
WHERE invoice."stripeFeeResponsibility" IS NULL;
