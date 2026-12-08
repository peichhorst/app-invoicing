type Account = { id: string; role: string; companyId?: string | null; isConfirmed?: boolean | null };

/** Workspace managers can support confirmed members at or below their own authority. */
export function canImpersonate(actor: Account, target: Account): boolean {
  if (!actor.isConfirmed || actor.id === target.id) return false;
  if (actor.role === "SUPERADMIN") return true;
  if (!target.isConfirmed || !actor.companyId || actor.companyId !== target.companyId) return false;
  return (actor.role === "OWNER" || actor.role === "ADMIN") && (target.role === "USER" || target.role === "ADMIN");
}
