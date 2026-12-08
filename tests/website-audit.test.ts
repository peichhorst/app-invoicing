import { describe, expect, it } from 'vitest';
import { analyzeWebsiteHtml } from '@/services/WebsiteAuditService';

describe('website audit service', () => {
  it('rewards a homepage with basic conversion and trust signals', () => {
    const html = `
      <html>
        <head>
          <title>Northwind Studio | Web Design for Local Businesses</title>
          <meta name="description" content="Responsive web design and SEO services for local businesses." />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <meta property="og:site_name" content="Northwind Studio" />
        </head>
        <body>
          <header>
            <h1>Web Design That Helps Local Businesses Get More Leads</h1>
            <a href="/contact">Request a Quote</a>
          </header>
          <main>
            <p>Northwind Studio helps contractors, photographers, and consultants improve their websites and generate better leads. Our team builds fast sites, improves calls to action, and strengthens local SEO.</p>
            <p>View our portfolio, read client reviews, and book a free consultation today. We are licensed, insured, and trusted by dozens of local companies.</p>
            <p>Every project starts with a homepage audit, messaging cleanup, and a practical plan for improving speed, mobile clarity, search visibility, and lead capture. We focus on service businesses that need a cleaner offer, stronger trust signals, and a clearer reason for visitors to contact the team.</p>
            <img src="/hero.jpg" alt="Northwind Studio website design examples" />
            <img src="/review.jpg" alt="Five-star client review" />
            <form action="/contact"><input type="email" /></form>
          </main>
        </body>
      </html>
    `;

    const result = analyzeWebsiteHtml('https://northwind.test', 'https://northwind.test', html);

    expect(result.companyName).toBe('Northwind Studio');
    expect(result.score).toBeGreaterThanOrEqual(85);
    expect(result.findings.every((finding) => finding.severity !== 'high')).toBe(true);
    expect(result.strengths).toContain('A visible call-to-action is present.');
    expect(result.tags).toContain('website-audit');
  });

  it('flags thin, weak homepages with missing basics', () => {
    const html = `
      <html>
        <head></head>
        <body>
          <div>Welcome.</div>
          <img src="/hero.jpg" />
          <img src="/work.jpg" />
          <img src="/team.jpg" />
        </body>
      </html>
    `;

    const result = analyzeWebsiteHtml('https://weak.test', 'http://weak.test', html);

    expect(result.score).toBeLessThan(50);
    expect(result.tags).toContain('missing-cta');
    expect(result.tags).toContain('missing-meta-description');
    expect(result.tags).toContain('missing-https');
    expect(result.notes).toContain('Weaknesses / opportunities');
  });
});
