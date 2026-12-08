import { describe, expect, it } from 'vitest';
import { canImpersonate } from '@/lib/impersonation-access';

const actor = { id: 'manager', isConfirmed: true, companyId: 'workspace', role: 'ADMIN' };
const target = { id: 'member', isConfirmed: true, companyId: 'workspace', role: 'USER' };

describe.each(['ADMIN', 'OWNER'])('%s workspace access', role => {
  const manager = { ...actor, role };
  it('allows confirmed users and admins in the same workspace', () => {
    expect(canImpersonate(manager, target)).toBe(true);
    expect(canImpersonate(manager, { ...target, role: 'ADMIN' })).toBe(true);
  });
  it.each([{ isConfirmed: false }, { companyId: 'other' }, { companyId: null }, { role: 'OWNER' }, { role: 'SUPERADMIN' }])(
    'rejects target outside management scope %o', change => {
      expect(canImpersonate(manager, { ...target, ...change })).toBe(false);
    });
});
it('requires a confirmed manager and a different target', () => {
  expect(canImpersonate({ ...actor, role: 'USER' }, target)).toBe(false);
  expect(canImpersonate({ ...actor, role: 'SUPERADMIN', isConfirmed: false }, target)).toBe(false);
  expect(canImpersonate(actor, actor)).toBe(false);
});
