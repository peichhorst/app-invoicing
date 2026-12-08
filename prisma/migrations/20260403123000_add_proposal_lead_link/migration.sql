ALTER TABLE "Proposal"
ALTER COLUMN "clientId" DROP NOT NULL;

ALTER TABLE "Proposal"
ADD COLUMN "leadId" TEXT;

CREATE INDEX "Proposal_leadId_idx" ON "Proposal"("leadId");

ALTER TABLE "Proposal"
ADD CONSTRAINT "Proposal_leadId_fkey"
FOREIGN KEY ("leadId") REFERENCES "Lead"("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
