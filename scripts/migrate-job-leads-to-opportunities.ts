import { prisma } from '../src/lib/prisma';
import { SearchOpportunityService } from '../src/services/SearchOpportunityService';

const JOB_SOURCE_MAP = new Map<string, string>([
  ['JSearch Job', 'jobs'],
  ['EchoThread Aggregate', 'jobdetails'],
  ['TheirStack Job', 'theirstack'],
  ['Reddit Post', 'reddit'],
]);

async function migrateJobLeads() {
  const leads = await prisma.lead.findMany({
    where: {
      source: {
        in: Array.from(JOB_SOURCE_MAP.keys()),
      },
      archived: false,
    },
  });

  let migrated = 0;

  for (const lead of leads) {
    const userId = lead.assignedToId;
    if (!userId || !lead.companyId) {
      console.warn(`Skipping lead ${lead.id} (missing userId/companyId)`);
      continue;
    }

    const payload = {
      title: lead.companyName ?? lead.name ?? 'Opportunity',
      companyName: lead.companyName ?? lead.name ?? undefined,
      companyWebsite: lead.website ?? undefined,
      source: lead.source ?? 'Opportunity Search',
      sourceType: JOB_SOURCE_MAP.get(lead.source ?? '') ?? 'jobdetails',
      description: lead.notes ?? undefined,
      notes: lead.notes ?? undefined,
      tags: ['migrated-lead', JOB_SOURCE_MAP.get(lead.source ?? '') ?? 'jobdetails'],
    };

    await SearchOpportunityService.upsert(userId, lead.companyId, payload);
    await prisma.lead.update({
      where: { id: lead.id },
      data: { archived: true },
    });
    migrated += 1;
  }

  console.log(`Migrated ${migrated} job/opportunity leads into search opportunities.`);
}

migrateJobLeads()
  .catch((error) => {
    console.error('Migration failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
