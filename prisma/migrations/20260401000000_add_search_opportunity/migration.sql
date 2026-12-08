CREATE TYPE "SearchOpportunityStatus" AS ENUM ('NEW', 'SAVED', 'REVIEWING', 'APPLIED', 'INTERVIEWING', 'WON', 'LOST', 'IGNORED');

CREATE TABLE "SearchOpportunity" (
  "id" text NOT NULL,
  "userId" text NOT NULL,
  "companyId" text NOT NULL,
  "clientId" text NULL,
  "title" text NOT NULL,
  "companyName" text NULL,
  "companyWebsite" text NULL,
  "source" text NOT NULL,
  "sourceType" text NOT NULL,
  "externalId" text NULL,
  "url" text NULL,
  "description" text NULL,
  "employmentType" text NULL,
  "opportunityType" text NULL,
  "location" text NULL,
  "remoteStatus" text NULL,
  "compensationText" text NULL,
  "compensationMin" double precision NULL,
  "compensationMax" double precision NULL,
  "datePosted" timestamp(3) NULL,
  "dateFound" timestamp(3) NULL,
  "score" double precision NULL,
  "status" "SearchOpportunityStatus" NOT NULL DEFAULT 'NEW',
  "tags" text[] NOT NULL DEFAULT '{}',
  "rawPayload" jsonb NULL,
  "notes" text NULL,
  "lastSeenAt" timestamp(3) NOT NULL DEFAULT now(),
  "createdAt" timestamp(3) NOT NULL DEFAULT now(),
  "updatedAt" timestamp(3) NOT NULL DEFAULT now(),
  CONSTRAINT "SearchOpportunity_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "SearchOpportunity_userId_idx" ON "SearchOpportunity" ("userId");
CREATE INDEX "SearchOpportunity_companyId_idx" ON "SearchOpportunity" ("companyId");
CREATE INDEX "SearchOpportunity_source_externalId_idx" ON "SearchOpportunity" ("source", "externalId");
CREATE INDEX "SearchOpportunity_company_title_url_idx" ON "SearchOpportunity" ("companyName", "title", "url");

ALTER TABLE "SearchOpportunity" ADD CONSTRAINT "SearchOpportunity_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE;
ALTER TABLE "SearchOpportunity" ADD CONSTRAINT "SearchOpportunity_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE;
ALTER TABLE "SearchOpportunity" ADD CONSTRAINT "SearchOpportunity_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE SET NULL;
