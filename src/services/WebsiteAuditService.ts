import { load } from 'cheerio';
import type { WebsiteAuditFinding } from '@/lib/website-audit-report';

const CTA_PATTERN =
  /\b(contact|call|book|schedule|quote|get started|request a demo|consultation|estimate)\b/i;
const TRUST_PATTERN =
  /\b(testimonials?|customer reviews?|client reviews?|case stud(y|ies)|portfolio|licensed|insured|awards?|years of experience)\b/i;
const FEATURED_ORDER = [
  'weak-contact-path', 'missing-cta', 'missing-viewport', 'missing-trust-signals',
  'missing-https', 'missing-title', 'missing-meta-description', 'missing-h1',
  'thin-copy', 'weak-title', 'weak-image-accessibility',
];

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
  if (score >= 85) return 'The page passed most HTML checks.';
  if (score >= 70) return 'The audit found a few areas to review.';
  if (score >= 50) return 'The audit found several areas to review.';
  return 'Start with the findings below and verify them in a browser before pitching a fix.';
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
 * Scores a page HTML snapshot using deterministic SEO, trust, and conversion checks.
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
  $('script, style, template, noscript, [hidden], [aria-hidden="true"]').remove();
  const textContent = normalizeText($('body').text());
  const wordCount = textContent ? textContent.split(/\s+/).filter(Boolean).length : 0;
  const hasViewport = $('meta[name="viewport"]').length > 0;
  const contactLinks = $('a[href]').toArray().filter((element) => {
    const href = $(element).attr('href')?.trim() ?? '';
    if (!href || href === '#' || /^javascript:/i.test(href)) return false;
    if (/^(mailto|tel):/i.test(href)) return true;
    return /\b(contact|book|booking|schedule|quote|consultation)\b/i.test(href + ' ' + $(element).text());
  });
  const contactForms = $('form').toArray().filter((element) => (
    $(element).find('textarea, input[type="tel"]').length > 0 ||
    /\b(contact|book|booking|schedule|quote|consultation)\b/i.test($(element).attr('action') ?? '')
  ));
  const contactSignals = contactLinks.length + contactForms.length;
  const ctaSignals = $('a, button')
    .toArray()
    .some((element) => CTA_PATTERN.test(normalizeText($(element).attr('aria-label') || $(element).text())));
  const trustSignals = TRUST_PATTERN.test(textContent);
  const images = $('img').toArray();
  const altCount = images.filter((img) => $(img).attr('alt') !== undefined).length;
  const altCoverage = images.length > 0 ? altCount / images.length : 1;
  const h1Count = $('h1').length;

  const findings: WebsiteAuditFinding[] = [];
  const strengths: string[] = [];
  let score = 100;

  const addFinding = (finding: Omit<WebsiteAuditFinding, 'message'>) => {
    findings.push({ ...finding, message: finding.title + '. ' + finding.recommendation });
    score -= finding.penalty;
  };

  if (!title) {
    addFinding({
      key: 'missing-title',
      severity: 'high',
      title: 'Page title missing',
      evidence: 'The page HTML has no non-empty title element.',
      impact: 'A descriptive title helps visitors identify the site in browser tabs and search results.',
      recommendation: 'Write a page title that names the business and its main service.',
      penalty: 18,
      tag: 'missing-title',
    });
  } else if (title.length < 25 || title.length > 65) {
    addFinding({
      key: 'weak-title',
      severity: 'medium',
      title: 'Review the page title',
      evidence: `${title.length} characters in the page title.`,
      impact: 'A vague or very long title can make the main offer harder to understand at a glance.',
      recommendation: 'Review the title for clarity and put the business name and main service early.',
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
      title: 'Page description missing',
      evidence: 'The HTML has neither a standard meta description nor an Open Graph description.',
      impact: 'A written description can explain the offer when platforms show a preview.',
      recommendation: 'Write a short description of the main service and whom it helps.',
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
      title: 'Mobile viewport tag missing',
      evidence: 'The page HTML has no viewport meta tag.',
      impact: 'Mobile browsers may display the page at desktop width.',
      recommendation: 'Add a responsive viewport setting and check the page on a narrow screen.',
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
      title: 'Primary heading missing',
      evidence: 'No H1 element was found in the page HTML inspected.',
      impact: 'A clear main heading helps readers understand the offer and navigate the page.',
      recommendation: 'Add a main heading that describes what the business does.',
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
      title: 'Page copy could use more detail',
      evidence: `${wordCount} words counted in the page HTML after removing scripts and hidden markup.`,
      impact: 'Visitors may need more context to decide whether the service fits their needs.',
      recommendation: 'Review the existing copy and add useful service details or a clear next step where needed.',
      penalty: 10,
      tag: 'thin-copy',
    });
  } else if (wordCount >= 300) {
    strengths.push('Page has enough text to communicate the offer.');
  }

  if (!ctaSignals) {
    addFinding({
      key: 'missing-cta',
      severity: 'high',
      title: 'No clear next-step link or button detected',
      evidence: 'No page link or button label matched a contact, quote, or booking action.',
      impact: 'A clear next step makes it easier for visitors to act after reading the offer.',
      recommendation: 'Add a specific action such as Request a quote or Book a consultation, then check it on mobile.',
      penalty: 14,
      tag: 'missing-cta',
    });
  } else {
    strengths.push('The page HTML includes an action-oriented link or button.');
  }

  if (contactSignals === 0) {
    addFinding({
      key: 'weak-contact-path',
      severity: 'high',
      title: 'No contact or booking path detected',
      evidence: 'No email, phone, contact or booking link, or contact form was detected in the page HTML.',
      impact: 'Visitors may have trouble finding where to ask a question or schedule a call.',
      recommendation: 'Add a Contact or Book a consultation link to the navigation and verify its destination.',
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
      title: 'No common trust signals detected',
      evidence: 'Page copy did not match common cues such as testimonials, case studies, or credentials.',
      impact: 'Relevant examples and credentials can help prospects judge whether the business is a fit.',
      recommendation: 'Add a real customer quote, work sample, or verifiable credential near the main offer.',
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
      title: 'Image alternative text needs review',
      evidence: `${images.length - altCount} of ${images.length} image elements have no alt attribute.`,
      impact: 'Missing alternatives can make informative images harder to understand with a screen reader.',
      recommendation: 'Describe informative images and use empty alternatives for decorative images.',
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
      title: 'Page resolved over HTTP',
      evidence: 'The final page URL uses HTTP.',
      impact: 'Visitors may see a browser warning or hesitate to submit details.',
      recommendation: 'Serve the page over HTTPS and redirect HTTP requests to the secure URL.',
      penalty: 15,
      tag: 'missing-https',
    });
  } else {
    strengths.push('The site resolves over HTTPS.');
  }

  findings.sort((left, right) => FEATURED_ORDER.indexOf(left.key) - FEATURED_ORDER.indexOf(right.key));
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
      reportVersion: 1,
      checkedAt: new Date().toISOString(),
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
 * Fetches a website page and returns a first-pass audit of the resolved HTML.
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
