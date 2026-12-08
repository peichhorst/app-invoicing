export type WebsiteSearchCampaignStatus =
  | 'DRAFT'
  | 'QUEUED'
  | 'DISCOVERING'
  | 'AUDITING'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED';

export type WebsiteCandidateStatus =
  | 'DISCOVERED'
  | 'VALIDATING'
  | 'VALID'
  | 'INVALID'
  | 'DUPLICATE'
  | 'AUDIT_QUEUED'
  | 'AUDITING'
  | 'AUDITED'
  | 'FAILED';

export type WebsiteAuditRunStatus =
  | 'QUEUED'
  | 'RUNNING'
  | 'COMPLETED'
  | 'FAILED'
  | 'TIMED_OUT';

export type WebsiteAuditPageType = 'HOMEPAGE' | 'CONTACT' | 'ABOUT' | 'SERVICE' | 'OTHER';

export type WebsiteAuditIssueSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';

export interface WebsiteSearchCampaignInput {
  name: string;
  industry: string;
  location?: string;
  keywords?: string[];
  maxDomains?: number;
  discoveryProvider: string;
}

export interface WebsiteSearchCampaignRecord extends WebsiteSearchCampaignInput {
  id: string;
  userId: string;
  companyId: string;
  keywords: string[];
  maxDomains: number;
  status: WebsiteSearchCampaignStatus;
  startedAt?: Date | null;
  completedAt?: Date | null;
  lastRunAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface WebsiteCandidateRecord {
  id: string;
  campaignId: string;
  businessName?: string | null;
  originalUrl: string;
  normalizedDomain: string;
  homepageUrl?: string | null;
  source: string;
  sourceQuery: string;
  locationHint?: string | null;
  industryHint?: string | null;
  status: WebsiteCandidateStatus;
  validationReason?: string | null;
  validationConfidence?: number | null;
  industryMatched?: boolean | null;
  locationMatched?: boolean | null;
  hasContactPath?: boolean | null;
  contactPathSummary?: string | null;
  lastValidatedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface WebsiteAuditRunRecord {
  id: string;
  candidateId: string;
  campaignId: string;
  status: WebsiteAuditRunStatus;
  startedAt?: Date | null;
  completedAt?: Date | null;
  overallScore?: number | null;
  auditHealthScore?: number | null;
  opportunityScore?: number | null;
  seoScore?: number | null;
  conversionScore?: number | null;
  trustScore?: number | null;
  mobileBasicsScore?: number | null;
  contactabilityScore?: number | null;
  summary?: string | null;
  rawResult?: Record<string, unknown> | null;
  errorMessage?: string | null;
  qualificationStatus?: string | null;
  qualificationReasons: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface WebsiteAuditPageRecord {
  id: string;
  auditRunId: string;
  url: string;
  pageType: WebsiteAuditPageType;
  statusCode?: number | null;
  title?: string | null;
  loadTimeMs?: number | null;
  htmlSize?: number | null;
  screenshotPath?: string | null;
  rawResult?: Record<string, unknown> | null;
  createdAt: Date;
}

export interface WebsiteAuditIssueRecord {
  id: string;
  auditRunId: string;
  auditPageId?: string | null;
  code: string;
  category: string;
  severity: WebsiteAuditIssueSeverity;
  confidence?: number | null;
  title: string;
  description: string;
  evidence?: Record<string, unknown> | null;
  recommendation?: string | null;
  createdAt: Date;
}

export interface WebsiteSearchCampaignStats {
  totalCandidates: number;
  discoveredCount: number;
  rejectedCount: number;
  queuedCount: number;
  auditsCompleted: number;
  auditsFailed: number;
  qualifiedCount: number;
}

export interface WebsiteSearchCampaignDetail extends WebsiteSearchCampaignRecord {
  stats: WebsiteSearchCampaignStats;
}
