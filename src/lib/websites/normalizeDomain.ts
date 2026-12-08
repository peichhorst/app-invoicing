import psl from 'psl';

export type NormalizedWebsiteDomain = {
  normalizedDomain: string;
  canonicalHomepageUrl: string;
};

const MOBILE_SUBDOMAINS = new Set(['m', 'mobile']);

function sanitizeHostname(hostname: string) {
  return hostname.trim().toLowerCase().replace(/\.+$/, '');
}

function removeSafeAliasSubdomain(hostname: string) {
  const parsed = psl.parse(hostname);
  if ('error' in parsed || !parsed.domain) {
    return hostname;
  }

  const subdomain = parsed.subdomain?.toLowerCase();
  if (!subdomain) {
    return hostname;
  }

  if (subdomain === 'www' || MOBILE_SUBDOMAINS.has(subdomain)) {
    return parsed.domain;
  }

  return hostname;
}

/**
 * Normalizes a website URL down to a canonical business homepage candidate.
 */
export function normalizeDomain(input: string): NormalizedWebsiteDomain | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const hasExplicitScheme = /^[a-z][a-z\d+\-.]*:/i.test(trimmed);
  if (hasExplicitScheme && !/^[a-z][a-z\d+\-.]*:\/\//i.test(trimmed)) {
    return null;
  }

  const candidate = hasExplicitScheme ? trimmed : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    return null;
  }

  const sanitizedHostname = sanitizeHostname(parsed.hostname);
  if (!sanitizedHostname) {
    return null;
  }

  const normalizedDomain = removeSafeAliasSubdomain(sanitizedHostname);
  if (!normalizedDomain) {
    return null;
  }

  const protocol = parsed.protocol === 'http:' ? 'http:' : 'https:';
  const canonicalHomepageUrl = `${protocol}//${normalizedDomain}/`;

  return {
    normalizedDomain,
    canonicalHomepageUrl,
  };
}
