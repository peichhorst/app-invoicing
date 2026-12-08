import { load } from 'cheerio';

const CTA_PATTERN =
  /\b(contact|call|book|schedule|quote|get started|request|consult|learn more|start|estimate)\b/i;
const TRUST_PATTERN =
  /\b(testimonial|review|reviews|case stud(y|ies)|portfolio|clients|trusted|licensed|insured|award|awards|years of experience)\b/i;

type WebsiteAuditFinding = {
  key: string;
  severity: 'high' | 'medium' | 'low';
  message: string;
  penalty: number;
  tag: string;
};

export type WebsiteAuditResult = {
  normalizedUrl: string;
  finalUrl: string;
  companyName: string;
  pageTitle: string | null;
  metaDescription: string | null;
  score: number;
  summary: string;
  strengths: string[];
  findings: WebsiteAuditFinding[];
  tags: string[];
  notes: string;
  rawPayload: Record<string, unknown>;
};

function normalizeText(value?: string | null) {
  return value?.replace(/\s+/g, ' ').trim() ?? '';
}

function titleCaseDomain(hostname: string) {
  return hostname
    .replace(/^www\./i, '')
    .split('.')
    .filter(Boolean)[0]
    ?.split(/[-_]/)
    .filter(Boolean)
    .map((token) => token.charAt(0).toUpperCase() + token.slice(1))
    .join(' ') || hostname;
}

function clampScore(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function describeScore(score: number) {
  if (score >= 85) return 'Strong website foundation with only minor improvement opportunities.';
  if (score >= 70) return 'Solid base, but there are visible conversion and presentation gaps.';
  if (score >= 50) return 'Mixed quality. The site has meaningful weaknesses that could hurt conversions.';
  return 'Weak website foundation with several clear opportunities for redesign and conversion improvements.';
}

function buildNotes(
  companyName: string,
  finalUrl: string,
  score: number,
  strengths: string[],
  findings: WebsiteAuditFinding[],
) {
  const lines = [
    `Website audit for ${companyName}`,
    `URL: ${finalUrl}`,
    `Audit score: ${score}/100`,
    '',
    'Strengths:',
    ...(strengths.length ? strengths.map((item) => `- ${item}`) : ['- No notable strengths captured yet.']),
    '',
    'Weaknesses / opportunities:',
    ...(findings.length ? findings.map((item) => `- ${item.message}`) : ['- No major issues detected in the first-pass audit.']),
  ];
  return lines.join('\n');
}

/**
 * Scores a homepage HTML snapshot using deterministic SEO, trust, and conversion checks.
 */
export function analyzeWebsiteHtml(normalizedUrl: string, finalUrl: string, html: string): WebsiteAuditResult {
  const $ = load(html);
  const hostname = new URL(finalUrl).hostname;
  const title = normalizeText($('title').first().text()) || null;
  const metaDescription =
    normalizeText($('meta[name="description"]').attr('content')) ||
    normalizeText($('meta[property="og:description"]').attr('content')) ||
    null;
  const siteName =
    normalizeText($('meta[property="og:site_name"]').attr('content')) ||
    normalizeText($('h1').first().text()) ||
    (title ? title.split(/[-|]/)[0]?.trim() ?? '' : '');
  const companyName = siteName || titleCaseDomain(hostname);
  const textContent = normalizeText($('body').text());
  const wordCount = textContent ? textContent.split(/\s+/).filter(Boolean).length : 0;
  const hasViewport = $('meta[name="viewport"]').length > 0;
  const contactSignals =
    $('a[href^="mailto:"]').length +
    $('a[href^="tel:"]').length +
    $('a[href*="contact"]').length +
    $('form').length;
  const ctaSignals = $('a, button')
    .toArray()
    .some((element) => CTA_PATTERN.test(normalizeText($(element).text())));
  const trustSignals = TRUST_PATTERN.test(textContent);
  const images = $('img').toArray();
  const altCount = images.filter((img) => normalizeText($(img).attr('alt')).length > 0).length;
  const altCoverage = images.length > 0 ? altCount / images.length : 1;
  const h1Count = $('h1').length;

  const findings: WebsiteAuditFinding[] = [];
  const strengths: string[] = [];
  let score = 100;

  const addFinding = (finding: WebsiteAuditFinding) => {
    findings.push(finding);
    score -= finding.penalty;
  };

  if (!title) {
    addFinding({
      key: 'missing-title',
      severity: 'high',
      message: 'Missing page title. This hurts search visibility and weakens first impressions.',
      penalty: 18,
      tag: 'missing-title',
    });
  } else if (title.length < 25 || title.length > 65) {
    addFinding({
      key: 'weak-title',
      severity: 'medium',
      message: 'Page title length looks weak for SEO and click-through clarity.',
      penalty: 6,
      tag: 'weak-title',
    });
  } else {
    strengths.push('Page title is present and reasonably sized.');
  }

  if (!metaDescription) {
    addFinding({
      key: 'missing-meta-description',
      severity: 'medium',
      message: 'Missing meta description. Search snippets and social previews are weaker than they should be.',
      penalty: 10,
      tag: 'missing-meta-description',
    });
  } else {
    strengths.push('Meta description is present.');
  }

  if (!hasViewport) {
    addFinding({
      key: 'missing-viewport',
      severity: 'medium',
      message: 'Missing viewport meta tag, which is a red flag for mobile rendering.',
      penalty: 8,
      tag: 'missing-mobile-basics',
    });
  } else {
    strengths.push('Mobile viewport tag is present.');
  }

  if (h1Count === 0) {
    addFinding({
      key: 'missing-h1',
      severity: 'medium',
      message: 'No H1 detected on the page. Messaging hierarchy looks weak.',
      penalty: 8,
      tag: 'missing-h1',
    });
  } else {
    strengths.push('Primary headline structure is present.');
  }

  if (wordCount < 150) {
    addFinding({
      key: 'thin-copy',
      severity: 'medium',
      message: 'Homepage copy is thin, which can make the offer feel unclear or untrustworthy.',
      penalty: 10,
      tag: 'thin-copy',
    });
  } else if (wordCount >= 300) {
    strengths.push('Homepage has enough text to communicate the offer.');
  }

  if (!ctaSignals) {
    addFinding({
      key: 'missing-cta',
      severity: 'high',
      message: 'No clear call-to-action was detected. Conversion path appears weak.',
      penalty: 14,
      tag: 'missing-cta',
    });
  } else {
    strengths.push('A visible call-to-action is present.');
  }

  if (contactSignals === 0) {
    addFinding({
      key: 'weak-contact-path',
      severity: 'high',
      message: 'No obvious contact path was detected from links or forms.',
      penalty: 12,
      tag: 'weak-contact-path',
    });
  } else {
    strengths.push('The site shows at least one contact path.');
  }

  if (!trustSignals) {
    addFinding({
      key: 'missing-trust-signals',
      severity: 'medium',
      message: 'Few trust signals were detected, such as reviews, portfolio, testimonials, or proof points.',
      penalty: 10,
      tag: 'missing-trust-signals',
    });
  } else {
    strengths.push('Trust-oriented content appears to be present.');
  }

  if (images.length >= 3 && altCoverage < 0.6) {
    addFinding({
      key: 'weak-image-accessibility',
      severity: 'low',
      message: 'Many images appear to be missing alt text, which weakens accessibility and polish.',
      penalty: 8,
      tag: 'weak-accessibility',
    });
  } else if (images.length > 0) {
    strengths.push('Image alt-text coverage looks acceptable for a first-pass audit.');
  }

  if (!finalUrl.startsWith('https://')) {
    addFinding({
      key: 'missing-https',
      severity: 'high',
      message: 'The site does not appear to resolve to HTTPS, which undermines trust.',
      penalty: 15,
      tag: 'missing-https',
    });
  } else {
    strengths.push('The site resolves over HTTPS.');
  }

  const finalScore = clampScore(score);
  const summary = describeScore(finalScore);
  const tags = Array.from(
    new Set([
      'website-audit',
      finalScore < 70 ? 'needs-work' : 'audit-reviewed',
      ...findings.map((finding) => finding.tag),
    ]),
  );
  const notes = buildNotes(companyName, finalUrl, finalScore, strengths, findings);

  return {
    normalizedUrl,
    finalUrl,
    companyName,
    pageTitle: title,
    metaDescription,
    score: finalScore,
    summary,
    strengths,
    findings,
    tags,
    notes,
    rawPayload: {
      normalizedUrl,
      finalUrl,
      hostname,
      title,
      metaDescription,
      metrics: {
        wordCount,
        hasViewport,
        h1Count,
        contactSignals,
        ctaSignals,
        trustSignals,
        imageCount: images.length,
        imageAltCoverage: Number(altCoverage.toFixed(2)),
      },
      strengths,
      findings,
      summary,
    },
  };
}

/**
 * Fetches a website homepage and returns a first-pass audit of the resolved HTML.
 */
export async function auditWebsite(url: string): Promise<WebsiteAuditResult> {
  const normalizedUrl = url.includes('://') ? url : `https://${url}`;
  const response = await fetch(normalizedUrl, {
    headers: {
      'User-Agent': 'ClientWave Website Audit/1.0 (+https://clientwave.app)',
      Accept: 'text/html,application/xhtml+xml',
    },
    redirect: 'follow',
    signal: AbortSignal.timeout(12000),
  });

  if (!response.ok) {
    throw new Error(`Website request failed with status ${response.status}.`);
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.toLowerCase().includes('text/html')) {
    throw new Error('The URL did not return an HTML page.');
  }

  const html = await response.text();
  if (!html.trim()) {
    throw new Error('The website returned an empty page.');
  }

  return analyzeWebsiteHtml(normalizedUrl, response.url, html);
}
