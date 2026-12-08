"use client";

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { INDUSTRY_KEYWORDS, OTHER_INDUSTRY_VALUE } from '@/constants/industry';
import type { SearchOpportunityInput } from '@/types/search-opportunity';

type JobPosting = {
  id?: string;
  job_id: string;
  title?: string;
  job_title: string;
  employer_name: string;
  employer_website?: string;
  companyWebsite?: string;
  companyDomain?: string;
  job_description?: string;
  job_location?: string;
  job_city?: string;
  job_country?: string;
  job_employment_type?: string;
  job_employment_types?: string[];
  job_apply_link?: string;
  job_google_link?: string;
  company?: string;
  location?: string;
  description?: string;
  job_publisher?: string;
  url?: string;
  applyLink?: string;
  domain?: string;
  enrichment?: { domain?: string };
};

type SearchResult = {
  id: string;
  title: string;
  body: string;
  link: string;
  meta: string;
  sourceType: 'jobdetails';
  description?: string;
  company?: string;
  applyUrl?: string;
  applyLink?: string;
  uiKey?: string;
  domain?: string;
  companyDomain?: string;
  companyWebsite?: string;
  externalId?: string;
  employmentType?: string;
  opportunityType?: string;
  location?: string;
  remoteStatus?: string;
  compensationText?: string;
  compensationMin?: number;
  compensationMax?: number;
  score?: number;
  datePosted?: string;
  rawPayload?: Record<string, unknown>;
};

type DashboardSearchUser = {
  city?: string | null;
  company?: {
    city?: string | null;
    industry?: string | null;
  } | null;
};

const buildLocationClause = (city?: string | null) => {
  const trimmedCity = city?.trim();
  return trimmedCity ? `("${trimmedCity}" OR "near me")` : '';
};

const getIndustryKeywords = (industry?: string | null) => {
  const selectedIndustry = industry?.trim();
  const lookupKey =
    selectedIndustry && INDUSTRY_KEYWORDS[selectedIndustry] ? selectedIndustry : OTHER_INDUSTRY_VALUE;
  return INDUSTRY_KEYWORDS[lookupKey] ?? INDUSTRY_KEYWORDS[OTHER_INDUSTRY_VALUE] ?? [];
};

const buildIndustryQuery = (industry?: string | null, city?: string | null) => {
  const keywords = getIndustryKeywords(industry);
  const keywordClause = keywords.join(' OR ');
  const locationClause = buildLocationClause(city);
  return locationClause ? `(${keywordClause}) ${locationClause}` : `(${keywordClause})`;
};

const extractDomainFromUrl = (value?: string) => {
  if (!value) return undefined;
  try {
    const normalized = value.includes('://') ? value : `https://${value}`;
    const url = new URL(normalized);
    return url.hostname.replace(/^www\./i, '');
  } catch {
    return undefined;
  }
};

const normalizeWebsiteUrl = (value?: string) => {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
};

type EchoThreadSearchProps = {
  variant?: 'modal' | 'embedded';
  autoFocus?: boolean;
};

export default function EchoThreadSearch({ variant = 'modal', autoFocus = false }: EchoThreadSearchProps) {
  const isEmbedded = variant === 'embedded';
  const [isOpen, setIsOpen] = useState(isEmbedded);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [debugSourceLog, setDebugSourceLog] = useState<string>('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedResultKeys, setSavedResultKeys] = useState<string[]>([]);
  const [searchTriggered, setSearchTriggered] = useState(false);
  const [currentUser, setCurrentUser] = useState<DashboardSearchUser | null>(null);
  const [savedOpportunityIds, setSavedOpportunityIds] = useState<Record<string, string>>({});
  const inputRef = useRef<HTMLInputElement | null>(null);
  const queryRef = useRef(query);
  useEffect(() => {
    queryRef.current = query;
  }, [query]);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const stored = window.localStorage.getItem('dashboard-search-saved-keys');
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as string[];
        setSavedResultKeys(Array.isArray(parsed) ? parsed : []);
      } catch {
        setSavedResultKeys([]);
      }
    }
  }, []);

  useEffect(() => {
    if (isEmbedded || typeof window === 'undefined') return undefined;
    const handleOpen = () => setIsOpen(true);
    window.addEventListener('dashboard-open-echo-thread-search', handleOpen);
    return () => {
      window.removeEventListener('dashboard-open-echo-thread-search', handleOpen);
    };
  }, [isEmbedded]);

  useEffect(() => {
    if (!autoFocus || !isOpen) return;
    inputRef.current?.focus();
  }, [autoFocus, isOpen]);

  useEffect(() => {
    let active = true;
    const fetchUser = async () => {
      try {
        const response = await fetch('/api/auth/me');
        if (!response.ok) return;
        const payload = await response.json();
        if (!active || !payload?.user) return;
        const user = payload.user;
        setCurrentUser({
          city: user.city ?? null,
          company: {
            city: user.company?.city ?? null,
            industry: user.company?.industry ?? null,
          },
        });
      } catch (error) {
        console.error('Failed to fetch dashboard user', error);
      }
    };
    void fetchUser();
    return () => {
      active = false;
    };
  }, []);

  const currentUserCity = useMemo(() => {
    const city = currentUser?.company?.city ?? currentUser?.city;
    return city?.trim() ?? '';
  }, [currentUser]);

  const currentUserIndustry = useMemo(() => {
    return currentUser?.company?.industry?.trim() ?? '';
  }, [currentUser]);
  const locationClause = useMemo(() => buildLocationClause(currentUserCity || undefined), [currentUserCity]);
  const keywordButtons = useMemo(() => getIndustryKeywords(currentUserIndustry).slice(0, 5), [currentUserIndustry]);

  const persistSavedKeys = (keys: string[]) => {
    setSavedResultKeys(keys);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('dashboard-search-saved-keys', JSON.stringify(keys));
    }
  };
  const getResultKey = useCallback(
    (result: SearchResult) => result.uiKey ?? `${result.sourceType}-${result.id}`,
    []
  );

  const handleSearch = useCallback(
    async (overrideQuery?: string, options?: { triggered?: boolean }) => {
      if (options?.triggered) setSearchTriggered(true);
      const baseQuery = overrideQuery ?? queryRef.current;
      const trimmedQuery = baseQuery?.trim() ?? '';
      const defaultIndustryQuery = buildIndustryQuery(currentUserIndustry, currentUserCity);
      const q = trimmedQuery || defaultIndustryQuery;
      if (!q.trim()) return;
      setSearchTriggered(true);
      setDebugSourceLog('');
      setLoading(true);
      try {
        const jobDetailsUrl = `https://echothread-eta.vercel.app/api/job-details?q=${encodeURIComponent(q)}`;
        const jobDetailsRes = await fetch(jobDetailsUrl);
        if (!jobDetailsRes.ok) throw new Error('Failed to fetch ClientWave Search results');
        const jobDetailsData = await jobDetailsRes.json();
        const jobDetailsResults: JobPosting[] =
          Array.isArray(jobDetailsData?.results) || Array.isArray(jobDetailsData?.data)
            ? (jobDetailsData.results ?? jobDetailsData.data)
            : [];

        const normalized: SearchResult[] = jobDetailsResults.map((job, idx: number) => {
          const applyUrl =
            job.applyLink ||
            job.job_apply_link ||
            job.job_google_link ||
            job.url ||
            job.job_id ||
            undefined;
          const link =
            applyUrl ||
            job.url ||
            job.job_apply_link ||
            job.job_google_link ||
            job.id ||
            job.job_id ||
            '#';
          const companyLabel =
            job.company || job.employer_name || job.job_publisher || 'Job Details';
          const locationLabel = job.location || job.job_location || job.job_city || 'Remote';
          const employmentType =
            job.job_employment_type ||
            (Array.isArray(job.job_employment_types) ? job.job_employment_types[0] : undefined) ||
            'Job Details';
          const metaParts = [
            companyLabel,
            locationLabel,
            employmentType !== 'Job Details' ? employmentType : null,
          ].filter(Boolean);
          const domainLabel =
            job.domain ||
            job.companyDomain ||
            job.enrichment?.domain ||
            extractDomainFromUrl(job.companyWebsite) ||
            extractDomainFromUrl(applyUrl) ||
            extractDomainFromUrl(job.url);

          return {
            id: job.id || job.job_id || `jobdetails-${idx}`,
            title: job.title || job.job_title || 'Job Details',
            body:
              (job.description || job.job_description)
                ?.split('\n')
                .slice(0, 5)
                .join(' ') || 'No description provided.',
            link,
            meta: metaParts.join(' • '),
            sourceType: 'jobdetails',
            description: job.description || job.job_description,
            company: companyLabel,
            applyUrl: applyUrl || undefined,
            domain: domainLabel ?? undefined,
            companyWebsite: job.companyWebsite || job.url || undefined,
            companyDomain: job.companyDomain ?? domainLabel ?? undefined,
            uiKey: `jobdetails-${job.id || job.job_id || idx}`,
          };
        });

        setResults(normalized);
      } catch (err) {
        console.error('Error fetching search results', err);
        setDebugSourceLog(`Search error: ${(err as Error).message}`);
        setResults([]);
      } finally {
        setLoading(false);
      }
    },
    [currentUserCity, currentUserIndustry]
  );

  const handleKeywordButtonClick = useCallback(
    (keyword: string) => {
      const queryForKeyword = locationClause ? `(${keyword}) ${locationClause}` : `(${keyword})`;
      setQuery(queryForKeyword);
      void handleSearch(queryForKeyword, { triggered: true });
    },
    [handleSearch, locationClause]
  );

  const emptyStateCopy = useMemo(() => {
    if (loading) return 'Searching for opportunities...';
    if (!query.trim()) {
      return 'No results found for the default industry/location query. Try a custom query.';
    }
    return `No results found for "${query.trim()}". Try another term.`;
  }, [loading, query]);

  const handleSaveOpportunity = useCallback(
    async (result: SearchResult) => {
      if (!result || savingId) return;
      const resultKey = getResultKey(result);
      setSavingId(resultKey);
      const applyLink = result.applyUrl ?? result.applyLink ?? result.link ?? undefined;
      const resultLink = result.link ?? undefined;
      const notesParts = [
        result.title,
        result.company ? `Company: ${result.company}` : undefined,
        result.meta ? `Summary: ${result.meta}` : undefined,
        result.description ?? result.body,
        result.employmentType ? `Employment: ${result.employmentType}` : undefined,
        result.location ? `Location: ${result.location}` : undefined,
        result.remoteStatus ? `Remote: ${result.remoteStatus}` : undefined,
        result.compensationText ? `Compensation: ${result.compensationText}` : undefined,
        applyLink ? `Apply Link: ${applyLink}` : undefined,
        resultLink && resultLink !== applyLink ? `Result Link: ${resultLink}` : undefined,
      ];
      const normalizedDomain =
        result.companyDomain ||
        result.domain ||
        extractDomainFromUrl(result.companyWebsite) ||
        extractDomainFromUrl(applyLink);
      const companyMeta = normalizedDomain
        ? await (async () => {
            try {
              const metaRes = await fetch('/api/company-meta', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ domain: normalizedDomain }),
              });
              if (metaRes.ok) {
                return metaRes.json();
              }
            } catch (err) {
              console.error('Company meta error', err);
            }
            return null;
          })()
        : null;
      if (companyMeta?.phone) {
        notesParts.push(`Phone: ${companyMeta.phone}`);
      }
      if (companyMeta?.industry) {
        notesParts.push(`Industry: ${companyMeta.industry}`);
      }
      if (companyMeta?.facebook_url) {
        notesParts.push(`Facebook: ${companyMeta.facebook_url}`);
      }
      if (companyMeta?.linkedin_url) {
        notesParts.push(`LinkedIn: ${companyMeta.linkedin_url}`);
      }
      const websiteCandidate =
        normalizeWebsiteUrl(result.companyWebsite) ||
        normalizeWebsiteUrl(normalizedDomain) ||
        undefined;
      if (websiteCandidate) {
        notesParts.push(`Website: ${websiteCandidate}`);
      }
      if (companyMeta?.email) {
        notesParts.push(`Company Email: ${companyMeta.email}`);
      }
      if (normalizedDomain) {
        notesParts.push(`Domain: ${normalizedDomain}`);
      }
      try {
        const enrichedContact = await (async () => {
          try {
            const payloadRes = await fetch('/api/enrich-lead', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                companyName: result.company || undefined,
                website: applyLink || result.link || undefined,
              }),
            });
            if (payloadRes.ok) {
              const json = await payloadRes.json();
              return { email: json?.email ?? null };
            }
          } catch (err) {
            console.error('Enrichment error', err);
          }
          return null;
        })();

        const candidateEmail = enrichedContact?.email ?? companyMeta?.email ?? null;
        if (candidateEmail) {
          notesParts.push(`Contact Email: ${candidateEmail}`);
        }

        const normalizedOpportunity = normalizeSearchResultToOpportunity(result, {
          notes: notesParts.filter(Boolean).join('\n'),
          applyUrl: applyLink,
        });

        const res = await fetch('/api/search-opportunities', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(normalizedOpportunity),
        });
        if (!res.ok) {
          const text = await res.text();
          throw new Error(text || 'Failed to save opportunity');
        }
        const opportunity = await res.json();
        const nextSavedKeys = Array.from(new Set([...savedResultKeys, resultKey]));
        persistSavedKeys(nextSavedKeys);
        setSavedOpportunityIds((prev) => ({
          ...prev,
          [resultKey]: opportunity.id,
        }));
      } catch (error) {
        console.error('Failed to save opportunity', error);
        window.alert('Unable to save opportunity at the moment.');
      } finally {
        setSavingId(null);
      }
    },
    [savingId, getResultKey, savedResultKeys]
  );

  const searchUi = (
    <>
      <div className={isEmbedded ? 'flex items-start justify-between gap-4' : 'flex items-center justify-between border-b border-zinc-200 px-6 py-4'}>
        <h2 className="text-lg font-semibold text-zinc-900">ClientWave Search</h2>
        {!isEmbedded && (
          <button
            onClick={() => setIsOpen(false)}
            className="text-sm font-semibold uppercase tracking-[0.3em] text-zinc-500 hover:text-zinc-800 transition"
          >
            Close
          </button>
        )}
      </div>
      <div className={isEmbedded ? 'mt-5' : 'px-6 py-2'}>
        <div className="mb-3 flex flex-wrap gap-2">
          <span className="pt-1 text-xs font-semibold uppercase tracking-[0.3em] text-zinc-500">Suggestions:</span>
          {keywordButtons.map((keyword) => (
            <button
              type="button"
              key={keyword}
              className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-semibold text-zinc-700 transition hover:border-brand-primary-300 hover:bg-brand-primary-50"
              onClick={() => handleKeywordButtonClick(keyword)}
            >
              {keyword}
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g., remote node developer"
            className="flex-1 rounded-lg border border-zinc-300 px-4 py-3 text-sm focus:border-brand-primary-600 focus:outline-none focus:ring-2 focus:ring-brand-primary-200"
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          />
          <button
            onClick={() => void handleSearch()}
            disabled={loading}
            className="rounded-lg bg-brand-primary-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-primary-700 disabled:opacity-50"
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
        </div>
        {debugSourceLog && (
          <p className="mt-2 text-xs text-rose-600">{debugSourceLog}</p>
        )}

        <div className={isEmbedded ? 'mt-6 max-h-[60vh] overflow-y-auto pr-2' : 'mt-6 max-h-[50vh] overflow-y-auto pr-8'}>
          {results.length > 0 ? (
            <div className="space-y-6">
              {results.map((item, index) => (
                <div
                  key={`${item.sourceType}-${item.id}-${index}`}
                  className="border-b border-zinc-200 pb-4 last:border-none"
                >
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-lg font-semibold text-brand-primary-600 hover:underline"
                  >
                    {item.title}
                  </a>
                  <p className="mt-1 text-xs text-zinc-700 px-01">{item.meta}</p>

                  <p className="mt-2 text-sm text-zinc-600 line-clamp-3">{item.body}</p>
                  <div className="mt-3 flex justify-start">
                    {(() => {
                      const resultKey = getResultKey(item);
                      const isSaved = savedResultKeys.includes(resultKey);
                      const viewOpportunityId = savedOpportunityIds[resultKey];
                      return (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            onClick={() => handleSaveOpportunity(item)}
                            disabled={savingId === resultKey || isSaved}
                            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] transition ${
                              isSaved
                                ? 'border-brand-primary-600 bg-brand-primary-600 text-white'
                                : 'border-zinc-200 text-zinc-700 hover:border-brand-primary-300 hover:bg-brand-primary-50'
                            }`}
                          >
                            {savingId === resultKey
                              ? 'Saving...'
                              : isSaved
                              ? 'Opportunity Saved'
                              : 'Save Opportunity'}
                          </button>
                          {isSaved && viewOpportunityId && (
                            <Link
                              href={`/dashboard/opportunities/${viewOpportunityId}`}
                              className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-primary-600"
                            >
                              View Opportunity
                            </Link>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              ))}
            </div>
          ) : searchTriggered ? (
            <p className="py-8 text-center text-sm text-zinc-500">{emptyStateCopy}</p>
          ) : (
            <p className="py-8 text-center text-sm text-zinc-500">Enter a query and hit search to surface opportunities.</p>
          )}
        </div>
      </div>
    </>
  );

  return (
    <>
      {isOpen && (
        isEmbedded ? (
          <div>{searchUi}</div>
        ) : (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6">
            <div className="w-full max-w-3xl max-h-[80vh] overflow-hidden rounded-2xl bg-white shadow-xl">
              {searchUi}
            </div>
          </div>
        )
      )}
    </>
  );
}

type NormalizationOptions = {
  notes?: string;
  applyUrl?: string | null;
};

const normalizeSearchResultToOpportunity = (
  result: SearchResult,
  options: NormalizationOptions
): SearchOpportunityInput => {
  const tagCandidates = [
    result.sourceType,
    result.employmentType,
    result.location,
    result.remoteStatus,
  ]
    .filter(Boolean)
    .map((value) => value?.trim())
    .filter(Boolean) as string[];

    const safeRawPayload = {
      id: result.id,
      title: result.title,
      company: result.company,
      applyUrl: result.applyUrl ?? result.applyLink ?? result.link,
      link: result.link,
      sourceType: result.sourceType,
      meta: result.meta,
      description: result.description ?? result.body,
    };

    return {
      title: result.title,
      companyName: result.company,
      companyWebsite: normalizeWebsiteUrl(result.companyWebsite),
      source: 'ClientWave Search',
      sourceType: result.sourceType,
      externalId: result.externalId,
      url: result.link,
      description: result.description ?? result.body,
      employmentType: result.employmentType,
      opportunityType: result.opportunityType ?? result.sourceType,
      location: result.location,
      remoteStatus: result.remoteStatus,
      compensationText: result.compensationText ?? result.meta,
      compensationMin: result.compensationMin,
      compensationMax: result.compensationMax,
      datePosted: result.datePosted,
      score: result.score,
      tags: Array.from(new Set(tagCandidates)),
      notes: options.notes,
      rawPayload: {
        ...safeRawPayload,
        applyUrl: options.applyUrl ?? safeRawPayload.applyUrl,
      },
    };
  };
