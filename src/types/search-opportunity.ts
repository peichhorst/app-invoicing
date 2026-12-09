export type SearchOpportunityStatus =
  | 'NEW'
  | 'SAVED'
  | 'REVIEWING'
  | 'CONTACTED'
  | 'REPLIED'
  | 'APPLIED'
  | 'INTERVIEWING'
  | 'WON'
  | 'LOST'
  | 'IGNORED';

export type SearchOpportunitySortBy = 'dateFound' | 'datePosted' | 'score' | 'updatedAt' | 'lastSeenAt';
export type SortOrder = 'asc' | 'desc';

export interface SearchOpportunityInput {
  title: string;
  companyName?: string;
  contactName?: string;
  email?: string;
  phone?: string;
  companyWebsite?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  source: string;
  sourceType: string;
  externalId?: string;
  url?: string;
  description?: string;
  employmentType?: string;
  opportunityType?: string;
  location?: string;
  remoteStatus?: string;
  compensationText?: string;
  compensationMin?: number;
  compensationMax?: number;
  datePosted?: string;
  dateFound?: string;
  score?: number;
  tags?: string[];
  notes?: string;
  rawPayload?: Record<string, unknown>;
  status?: SearchOpportunityStatus;
}

export interface SearchOpportunityRecord {
  id: string;
  userId: string;
  companyId: string;
  leadId?: string | null;
  clientId?: string | null;
  title: string;
  companyName?: string | null;
  contactName?: string | null;
  email?: string | null;
  phone?: string | null;
  companyWebsite?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  country?: string | null;
  source: string;
  sourceType: string;
  externalId?: string | null;
  url?: string | null;
  description?: string | null;
  employmentType?: string | null;
  opportunityType?: string | null;
  location?: string | null;
  remoteStatus?: string | null;
  compensationText?: string | null;
  compensationMin?: number | null;
  compensationMax?: number | null;
  datePosted?: Date | null;
  dateFound?: Date | null;
  score?: number | null;
  status: SearchOpportunityStatus;
  tags: string[];
  rawPayload?: Record<string, unknown> | null;
  notes?: string | null;
  lastSeenAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface SearchOpportunityFilters {
  query?: string;
  status?: SearchOpportunityStatus[];
  source?: string[];
  excludeWebsiteAudits?: boolean;
  remoteStatus?: string[];
  scoreMin?: number;
  scoreMax?: number;
  compensationMin?: number;
  compensationMax?: number;
  datePostedAfter?: Date;
  datePostedBefore?: Date;
  dateFoundAfter?: Date;
  dateFoundBefore?: Date;
  page?: number;
  limit?: number;
  sortBy?: SearchOpportunitySortBy;
  sortOrder?: SortOrder;
}

export interface SearchOpportunityUpsertResult {
  opportunity: SearchOpportunityRecord;
  isNew: boolean;
}
