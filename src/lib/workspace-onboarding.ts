import { isDefaultCompanyName } from './company-name';

type SetupUser = {
  id: string;
  role: string;
  name?: string | null;
  isOnboarded?: boolean;
  switchBackEmail?: string | null;
  company?: { ownerId?: string | null; isOnboarded?: boolean } | null;
};

export function personalName(value?: string | null) {
  const name = value?.trim() ?? '';
  return name.toLowerCase() === 'new user' ? '' : name;
}

export function workspaceName(value?: string | null) {
  return isDefaultCompanyName(value) ? '' : value?.trim() ?? '';
}

/** Choose required first-run details from the authenticated account, including legacy completion. */
export function requiredWorkspaceSetup(user: SetupUser): 'owner' | 'member' | null {
  if (user.switchBackEmail || user.role === 'SUPERADMIN' || user.isOnboarded) return null;
  const owner = user.company?.ownerId ? user.company.ownerId === user.id : user.role === 'OWNER';
  if (owner) return user.company?.isOnboarded ? null : 'owner';
  return personalName(user.name) ? null : 'member';
}
