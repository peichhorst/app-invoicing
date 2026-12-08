ALTER TABLE "SearchOpportunity"
  ADD COLUMN IF NOT EXISTS "leadId" text NULL,
  ADD COLUMN IF NOT EXISTS "contactName" text NULL,
  ADD COLUMN IF NOT EXISTS "email" text NULL,
  ADD COLUMN IF NOT EXISTS "phone" text NULL,
  ADD COLUMN IF NOT EXISTS "addressLine1" text NULL,
  ADD COLUMN IF NOT EXISTS "addressLine2" text NULL,
  ADD COLUMN IF NOT EXISTS "city" text NULL,
  ADD COLUMN IF NOT EXISTS "state" text NULL,
  ADD COLUMN IF NOT EXISTS "postalCode" text NULL,
  ADD COLUMN IF NOT EXISTS "country" text NULL;

CREATE INDEX IF NOT EXISTS "SearchOpportunity_leadId_idx" ON "SearchOpportunity" ("leadId");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'SearchOpportunity_leadId_fkey'
  ) THEN
    ALTER TABLE "SearchOpportunity"
      ADD CONSTRAINT "SearchOpportunity_leadId_fkey"
      FOREIGN KEY ("leadId")
      REFERENCES "Lead"("id")
      ON DELETE SET NULL
      ON UPDATE CASCADE;
  END IF;
END $$;
