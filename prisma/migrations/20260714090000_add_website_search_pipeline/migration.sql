CREATE TYPE "WebsiteSearchCampaignStatus" AS ENUM (
  'DRAFT',
  'QUEUED',
  'DISCOVERING',
  'AUDITING',
  'COMPLETED',
  'FAILED',
  'CANCELLED'
);

CREATE TYPE "WebsiteCandidateStatus" AS ENUM (
  'DISCOVERED',
  'VALIDATING',
  'VALID',
  'INVALID',
  'DUPLICATE',
  'AUDIT_QUEUED',
  'AUDITING',
  'AUDITED',
  'FAILED'
);

CREATE TYPE "WebsiteAuditRunStatus" AS ENUM (
  'QUEUED',
  'RUNNING',
  'COMPLETED',
  'FAILED',
  'TIMED_OUT'
);

CREATE TYPE "WebsiteAuditPageType" AS ENUM (
  'HOMEPAGE',
  'CONTACT',
  'ABOUT',
  'SERVICE',
  'OTHER'
);

CREATE TYPE "WebsiteAuditIssueSeverity" AS ENUM (
  'CRITICAL',
  'HIGH',
  'MEDIUM',
  'LOW',
  'INFO'
);

CREATE TABLE "WebsiteSearchCampaign" (
  "id" text NOT NULL,
  "userId" text NOT NULL,
  "companyId" text NOT NULL,
  "name" text NOT NULL,
  "industry" text NOT NULL,
  "location" text NULL,
  "keywords" text[] NOT NULL DEFAULT '{}',
  "maxDomains" integer NOT NULL DEFAULT 25,
  "status" "WebsiteSearchCampaignStatus" NOT NULL DEFAULT 'DRAFT',
  "discoveryProvider" text NOT NULL,
  "startedAt" timestamp(3) NULL,
  "completedAt" timestamp(3) NULL,
  "lastRunAt" timestamp(3) NULL,
  "createdAt" timestamp(3) NOT NULL DEFAULT now(),
  "updatedAt" timestamp(3) NOT NULL DEFAULT now(),
  CONSTRAINT "WebsiteSearchCampaign_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WebsiteCandidate" (
  "id" text NOT NULL,
  "campaignId" text NOT NULL,
  "businessName" text NULL,
  "originalUrl" text NOT NULL,
  "normalizedDomain" text NOT NULL,
  "homepageUrl" text NULL,
  "source" text NOT NULL,
  "sourceQuery" text NOT NULL,
  "locationHint" text NULL,
  "industryHint" text NULL,
  "status" "WebsiteCandidateStatus" NOT NULL DEFAULT 'DISCOVERED',
  "validationReason" text NULL,
  "validationConfidence" double precision NULL,
  "industryMatched" boolean NULL,
  "locationMatched" boolean NULL,
  "hasContactPath" boolean NULL,
  "contactPathSummary" text NULL,
  "lastValidatedAt" timestamp(3) NULL,
  "createdAt" timestamp(3) NOT NULL DEFAULT now(),
  "updatedAt" timestamp(3) NOT NULL DEFAULT now(),
  CONSTRAINT "WebsiteCandidate_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WebsiteAuditRun" (
  "id" text NOT NULL,
  "candidateId" text NOT NULL,
  "campaignId" text NOT NULL,
  "status" "WebsiteAuditRunStatus" NOT NULL DEFAULT 'QUEUED',
  "startedAt" timestamp(3) NULL,
  "completedAt" timestamp(3) NULL,
  "overallScore" double precision NULL,
  "auditHealthScore" double precision NULL,
  "opportunityScore" double precision NULL,
  "seoScore" double precision NULL,
  "conversionScore" double precision NULL,
  "trustScore" double precision NULL,
  "mobileBasicsScore" double precision NULL,
  "contactabilityScore" double precision NULL,
  "summary" text NULL,
  "rawResult" jsonb NULL,
  "errorMessage" text NULL,
  "qualificationStatus" text NULL,
  "qualificationReasons" text[] NOT NULL DEFAULT '{}',
  "createdAt" timestamp(3) NOT NULL DEFAULT now(),
  "updatedAt" timestamp(3) NOT NULL DEFAULT now(),
  CONSTRAINT "WebsiteAuditRun_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WebsiteAuditPage" (
  "id" text NOT NULL,
  "auditRunId" text NOT NULL,
  "url" text NOT NULL,
  "pageType" "WebsiteAuditPageType" NOT NULL,
  "statusCode" integer NULL,
  "title" text NULL,
  "loadTimeMs" integer NULL,
  "htmlSize" integer NULL,
  "screenshotPath" text NULL,
  "rawResult" jsonb NULL,
  "createdAt" timestamp(3) NOT NULL DEFAULT now(),
  CONSTRAINT "WebsiteAuditPage_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WebsiteAuditIssue" (
  "id" text NOT NULL,
  "auditRunId" text NOT NULL,
  "auditPageId" text NULL,
  "code" text NOT NULL,
  "category" text NOT NULL,
  "severity" "WebsiteAuditIssueSeverity" NOT NULL,
  "confidence" double precision NULL,
  "title" text NOT NULL,
  "description" text NOT NULL,
  "evidence" jsonb NULL,
  "recommendation" text NULL,
  "createdAt" timestamp(3) NOT NULL DEFAULT now(),
  CONSTRAINT "WebsiteAuditIssue_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "WebsiteSearchCampaign_userId_idx" ON "WebsiteSearchCampaign" ("userId");
CREATE INDEX "WebsiteSearchCampaign_companyId_idx" ON "WebsiteSearchCampaign" ("companyId");
CREATE INDEX "WebsiteSearchCampaign_companyId_status_idx" ON "WebsiteSearchCampaign" ("companyId", "status");
CREATE INDEX "WebsiteSearchCampaign_companyId_createdAt_idx" ON "WebsiteSearchCampaign" ("companyId", "createdAt");

CREATE UNIQUE INDEX "WebsiteCandidate_campaignId_normalizedDomain_key" ON "WebsiteCandidate" ("campaignId", "normalizedDomain");
CREATE INDEX "WebsiteCandidate_campaignId_idx" ON "WebsiteCandidate" ("campaignId");
CREATE INDEX "WebsiteCandidate_normalizedDomain_idx" ON "WebsiteCandidate" ("normalizedDomain");
CREATE INDEX "WebsiteCandidate_status_idx" ON "WebsiteCandidate" ("status");
CREATE INDEX "WebsiteCandidate_normalizedDomain_createdAt_idx" ON "WebsiteCandidate" ("normalizedDomain", "createdAt");

CREATE INDEX "WebsiteAuditRun_campaignId_idx" ON "WebsiteAuditRun" ("campaignId");
CREATE INDEX "WebsiteAuditRun_candidateId_idx" ON "WebsiteAuditRun" ("candidateId");
CREATE INDEX "WebsiteAuditRun_status_idx" ON "WebsiteAuditRun" ("status");
CREATE INDEX "WebsiteAuditRun_candidateId_createdAt_idx" ON "WebsiteAuditRun" ("candidateId", "createdAt");

CREATE INDEX "WebsiteAuditPage_auditRunId_idx" ON "WebsiteAuditPage" ("auditRunId");
CREATE INDEX "WebsiteAuditPage_auditRunId_pageType_idx" ON "WebsiteAuditPage" ("auditRunId", "pageType");

CREATE INDEX "WebsiteAuditIssue_auditRunId_idx" ON "WebsiteAuditIssue" ("auditRunId");
CREATE INDEX "WebsiteAuditIssue_auditPageId_idx" ON "WebsiteAuditIssue" ("auditPageId");
CREATE INDEX "WebsiteAuditIssue_severity_idx" ON "WebsiteAuditIssue" ("severity");
CREATE INDEX "WebsiteAuditIssue_auditRunId_severity_idx" ON "WebsiteAuditIssue" ("auditRunId", "severity");

ALTER TABLE "WebsiteSearchCampaign"
  ADD CONSTRAINT "WebsiteSearchCampaign_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "WebsiteSearchCampaign"
  ADD CONSTRAINT "WebsiteSearchCampaign_companyId_fkey"
  FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "WebsiteCandidate"
  ADD CONSTRAINT "WebsiteCandidate_campaignId_fkey"
  FOREIGN KEY ("campaignId") REFERENCES "WebsiteSearchCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "WebsiteAuditRun"
  ADD CONSTRAINT "WebsiteAuditRun_candidateId_fkey"
  FOREIGN KEY ("candidateId") REFERENCES "WebsiteCandidate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "WebsiteAuditRun"
  ADD CONSTRAINT "WebsiteAuditRun_campaignId_fkey"
  FOREIGN KEY ("campaignId") REFERENCES "WebsiteSearchCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "WebsiteAuditPage"
  ADD CONSTRAINT "WebsiteAuditPage_auditRunId_fkey"
  FOREIGN KEY ("auditRunId") REFERENCES "WebsiteAuditRun"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "WebsiteAuditIssue"
  ADD CONSTRAINT "WebsiteAuditIssue_auditRunId_fkey"
  FOREIGN KEY ("auditRunId") REFERENCES "WebsiteAuditRun"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "WebsiteAuditIssue"
  ADD CONSTRAINT "WebsiteAuditIssue_auditPageId_fkey"
  FOREIGN KEY ("auditPageId") REFERENCES "WebsiteAuditPage"("id") ON DELETE SET NULL ON UPDATE CASCADE;
