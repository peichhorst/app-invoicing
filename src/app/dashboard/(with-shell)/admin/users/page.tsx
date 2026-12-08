import prisma from '@lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { describePlan, isManualProSubscriptionId } from '@/lib/plan';
import { getDirectSubscriptionRates } from '@/services/sitewide-subscription-rate';
import { redirect } from 'next/navigation';
import { AdminUsersTable } from './AdminUsersTable';

export const dynamic = 'force-dynamic';

export default async function AdminUsersPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/dashboard');
  if (user.role === 'OWNER') redirect('/dashboard/team');
  if (user.role !== 'SUPERADMIN') redirect('/dashboard');

  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      companyId: true,
      role: true,
      planTier: true,
      proTrialEndsAt: true,
      createdAt: true,
      stripeSubscriptionId: true,
      subscriptionCancelAt: true,
      isConfirmed: true,
      company: {
        select: {
          name: true,
          owner: { select: { id: true, role: true, planTier: true, proTrialEndsAt: true, createdAt: true, stripeSubscriptionId: true, subscriptionCancelAt: true } },
        },
      },
    },
    orderBy: [{ company: { name: 'asc' } }, { name: 'asc' }, { email: 'asc' }],
  });

  const withPlan = users.map((user) => {
    const planOwner = user.company?.owner ?? user;
    const plan=describePlan(planOwner);
    return {
      ...user,
      planTier: plan.effectiveTier === 'PRO' ? plan.planTier : 'FREE',
      planTrialEndsAt: plan.trialEndsAt?.toISOString() ?? null,
      planOwnerId: planOwner.id,
      planSubscriptionCancelAt: planOwner.subscriptionCancelAt?.toISOString() ?? null,
      isPlanStripeManaged: Boolean(planOwner.stripeSubscriptionId && !isManualProSubscriptionId(planOwner.stripeSubscriptionId)),
    };
  });

  // The plan badge describes workspace access. Only its direct subscriber gets a price.
  const directSubscribers = withPlan.filter(member =>
    member.id === member.planOwnerId && member.planTier === 'PRO' &&
    member.isPlanStripeManaged && member.stripeSubscriptionId?.startsWith('sub_')
  );
  const rates = await getDirectSubscriptionRates(directSubscribers.map(member => member.stripeSubscriptionId!));
  const directRates = new Map(directSubscribers.map(member =>
    [member.id, rates.get(member.stripeSubscriptionId!) ?? 'Rate unavailable'] as const
  ));

  const sorted = [...withPlan].sort((a, b) => {
    const companyA = (a.company?.name || '').toLowerCase();
    const companyB = (b.company?.name || '').toLowerCase();
    if (companyA !== companyB) return companyA.localeCompare(companyB);
    const roleRank = (role: string) => (role === 'OWNER' ? 0 : 1);
    const roleDiff = roleRank(a.role) - roleRank(b.role);
    if (roleDiff !== 0) return roleDiff;
    const nameA = (a.name || a.email || '').toLowerCase();
    const nameB = (b.name || b.email || '').toLowerCase();
    return nameA.localeCompare(nameB);
  });

  return (
    <div className="min-h-screen bg-gray-50 px-0 py-6 sm:px-0 sm:py-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-3xl font-semibold text-gray-900">Sitewide Users</h1>
        </div>
        <div className="min-w-0 rounded-2xl border border-zinc-200 bg-white shadow-sm">
          <AdminUsersTable viewerId={user.id} switched={Boolean(user.switchBackEmail)} members={sorted.map(member => ({ ...member, subscriptionRate: directRates.get(member.id) }))} />
        </div>
      </div>
    </div>
  );
}
