import {getTrialWindow} from './trial-policy';
export type AdminUserSubscription = {
  id: string;
  planTier?: string | null;
  planOwnerId?: string | null;
  planTrialEndsAt?: string | null;
  isPlanStripeManaged?: boolean;
  planSubscriptionCancelAt?: string | null;
};

/** Describe saved platform billing without treating trials, grants, or team seats as separate payments. */
export function describeAdminUserSubscription(member: AdminUserSubscription, now = new Date()) {
  const tier = member.planTier?.trim().toUpperCase();
  const inherited = Boolean(member.planOwnerId && member.planOwnerId !== member.id);
  const cancel = member.planSubscriptionCancelAt ? new Date(member.planSubscriptionCancelAt) : null;
  const ended = cancel && !Number.isNaN(cancel.getTime()) && cancel <= now;
  const trial=tier!=='PRO'&&member.planTrialEndsAt?getTrialWindow({proTrialEndsAt:member.planTrialEndsAt},now.getTime()):null;
  const expiredTrial=trial?.phase==='expired'&&tier!=='PRO';
  const trialGrace=trial?.phase==='grace'&&tier==='PRO_TRIAL';
  const stripePro = tier === 'PRO' && member.isPlanStripeManaged;
  return {
    label: stripePro ? ended ? 'Ended' : 'Subscribed' : expiredTrial ? 'Trial expired' : trialGrace ? 'Trial grace' : tier === 'PRO_TRIAL' ? 'Trial' : tier === 'PRO' ? 'Manual' : member.isPlanStripeManaged ? 'Stripe linked' : 'No paid subscription',
    tone: stripePro && !ended ? 'paid' : tier === 'PRO_TRIAL'&&!expiredTrial ? 'trial' : 'neutral',
    inherited,
    trialDate: (expiredTrial||trialGrace?trial?.graceEndsAt:trial?.trialEndsAt)?.toISOString()??null,
    trialDateLabel: expiredTrial?'Expired':trialGrace?'Grace until':'Ends',
    cancelAt: stripePro && cancel && !Number.isNaN(cancel.getTime()) ? cancel.toISOString() : null,
  };
}
