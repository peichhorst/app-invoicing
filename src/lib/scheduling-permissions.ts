type SchedulingActor = { id: string; role: string; companyId?: string | null; company?: { id: string } | null };
/** Permit personal booking management, workspace admins within their tenant, and platform superadmins. */
export function canManageHostBookings(actor: SchedulingActor, host: { id: string; companyId?: string | null }): boolean {
  if (actor.id === host.id || actor.role === 'SUPERADMIN') return true;
  const companyId = actor.companyId ?? actor.company?.id;
  return Boolean(companyId && host.companyId === companyId && (actor.role === 'OWNER' || actor.role === 'ADMIN'));
}
