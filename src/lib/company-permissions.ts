/** Roles allowed to manage settings within their current workspace. */
export function canManageCompanySettings(role?: string | null): boolean {
  return ['OWNER', 'ADMIN', 'SUPERADMIN'].includes((role ?? '').trim().toUpperCase());
}
