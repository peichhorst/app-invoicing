import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { WEBSITE_AUDIT_SOURCE } from '@/lib/website-audit-report';
import { SearchOpportunityService } from '@/services/SearchOpportunityService';
import { auditWebsite } from '@/services/WebsiteAuditService';
import type { SearchOpportunityInput } from '@/types/search-opportunity';

const requestSchema = z.object({
  url: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user?.companyId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = requestSchema.parse(await request.json());
    const audit = await auditWebsite(body.url);
    const externalId = new URL(audit.finalUrl).hostname.replace(/^www\./i, '').toLowerCase();

    const payload: SearchOpportunityInput = {
      title: `Website Audit - ${audit.companyName}`,
      companyName: audit.companyName,
      companyWebsite: audit.finalUrl,
      source: WEBSITE_AUDIT_SOURCE,
      sourceType: WEBSITE_AUDIT_SOURCE,
      externalId,
      url: audit.finalUrl,
      description: audit.summary,
      opportunityType: WEBSITE_AUDIT_SOURCE,
      score: audit.score,
      tags: audit.tags,
      rawPayload: audit.rawPayload,
      status: 'NEW',
    };

    const result = await SearchOpportunityService.upsert(user.id, user.companyId, payload);

    return NextResponse.json(
      {
        opportunity: result.opportunity,
        audit,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.issues.map((issue) => issue.message).join(', ') },
        { status: 400 },
      );
    }
    const message = error instanceof Error ? error.message : 'Unable to audit website.';
    console.error('Website audit failed', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
