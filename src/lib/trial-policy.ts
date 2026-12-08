const DAY_MS = 24 * 60 * 60 * 1000;
export const TRIAL_LENGTH_MS = 30 * DAY_MS;
export const TRIAL_GRACE_LENGTH_MS = 7 * DAY_MS;

type TrialDates = {
  proTrialEndsAt?: Date | string | null;
  createdAt?: Date | string | null;
};
function validDate(value?: Date | string | null) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
}

/** Missing legacy deadlines inherit the original registration trial; they never start a fresh trial. */
export function getTrialWindow(user: TrialDates, now = Date.now()) {
  const registered = validDate(user.createdAt);
  const trialEndsAt =
    validDate(user.proTrialEndsAt) ??
    (registered ? new Date(registered.getTime() + TRIAL_LENGTH_MS) : null);
  const graceEndsAt = trialEndsAt
    ? new Date(trialEndsAt.getTime() + TRIAL_GRACE_LENGTH_MS)
    : null;
  const phase: "active" | "grace" | "expired" | "invalid" =
    !trialEndsAt || !graceEndsAt
      ? "invalid"
      : now < trialEndsAt.getTime()
        ? "active"
        : now < graceEndsAt.getTime()
          ? "grace"
          : "expired";
  return { trialEndsAt, graceEndsAt, phase };
}
