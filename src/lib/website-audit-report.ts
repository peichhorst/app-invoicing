import { z } from 'zod';

export const WEBSITE_AUDIT_SOURCE = 'Website Audit';

const findingSchema = z.object({
  key: z.string(),
  title: z.string(),
  severity: z.enum(['high', 'medium', 'low']),
  evidence: z.string(),
  impact: z.string(),
  recommendation: z.string(),
  message: z.string(),
  penalty: z.number(),
  tag: z.string(),
});

export type WebsiteAuditFinding = z.infer<typeof findingSchema>;

const reportSchema = z.object({
  reportVersion: z.literal(1),
  checkedAt: z.iso.datetime(),
  finalUrl: z.url({ protocol: /^https?$/ }),
  findings: z.array(findingSchema),
  strengths: z.array(z.string()),
  summary: z.string(),
});

/** Read structured reports while allowing older audits to use their original description and notes. */
export function readWebsiteAuditReport(value: unknown) {
  const result = reportSchema.safeParse(value);
  return result.success ? result.data : null;
}
