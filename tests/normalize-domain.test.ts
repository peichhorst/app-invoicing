import { describe, expect, it } from 'vitest';
import { normalizeDomain } from '@/lib/websites/normalizeDomain';
import { parseWebsiteSearchKeywords } from '@/lib/websites/parseKeywords';

describe('normalizeDomain', () => {
  it('normalizes a standard www URL down to the root domain and homepage', () => {
    expect(normalizeDomain('https://www.Example.com/contact?source=google')).toEqual({
      normalizedDomain: 'example.com',
      canonicalHomepageUrl: 'https://example.com/',
    });
  });

  it('preserves explicit http until validation decides whether https works', () => {
    expect(normalizeDomain('http://example.com/about/')).toEqual({
      normalizedDomain: 'example.com',
      canonicalHomepageUrl: 'http://example.com/',
    });
  });

  it('strips safe mobile subdomains', () => {
    expect(normalizeDomain('https://m.example.com/services')).toEqual({
      normalizedDomain: 'example.com',
      canonicalHomepageUrl: 'https://example.com/',
    });
  });

  it('preserves meaningful subdomains that are not safe aliases', () => {
    expect(normalizeDomain('https://west.example.com/contact')).toEqual({
      normalizedDomain: 'west.example.com',
      canonicalHomepageUrl: 'https://west.example.com/',
    });
  });

  it('rejects malformed inputs', () => {
    expect(normalizeDomain('not a real url ???')).toBeNull();
    expect(normalizeDomain('mailto:test@example.com')).toBeNull();
  });
});

describe('parseWebsiteSearchKeywords', () => {
  it('splits comma and newline separated keywords and removes duplicates', () => {
    expect(
      parseWebsiteSearchKeywords('emergency plumbing, drain cleaning\nemergency plumbing'),
    ).toEqual(['emergency plumbing', 'drain cleaning']);
  });
});
