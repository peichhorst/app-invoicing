'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

import { RecordTable } from '@/components/lists/RecordTable';
import { useListPage, ListPagination } from '@/components/lists/ListPagination';
import { useRouter } from 'next/navigation';

import { DeleteUserButton } from './DeleteUserButton';

import { ImpersonateUserButton } from './ImpersonateUserButton';

import { Link as LinkIcon, Trash2 } from 'lucide-react';
import { describeAdminUserSubscription } from '@/lib/admin-user-subscription';

import { ConfirmationModal } from '@/components/ui/ConfirmationModal';



type Member = {

  id: string;

  name?: string | null;

  email: string;
  phone?: string | null;

  company?: { name?: string | null } | null;

  role: string;

  isConfirmed?: boolean | null;
  planTier?: string | null;
  subscriptionRate?: string;
  planOwnerId?: string | null;
  planTrialEndsAt?: string | null;
  isPlanStripeManaged?: boolean;
  planSubscriptionCancelAt?: string | null;
};


const getInitials = (name?: string | null, email?: string) => {

  const trimmed = name?.trim();

  if (trimmed) {

    const parts = trimmed.split(/\s+/).filter(Boolean);

    if (parts.length === 1) {

      return (parts[0][0] ?? 'U').toUpperCase();

    }

    const initials = parts.map((part) => part[0]).join('').slice(0, 3);

    return (initials || 'U').toUpperCase();

  }

  const fallback = email?.trim()?.[0];

  return (fallback || 'U').toUpperCase();

};



function SelectAllUsers({ selected, total, disabled, onChange }: { selected: number; total: number; disabled: boolean; onChange: (checked: boolean) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (ref.current) ref.current.indeterminate = selected > 0 && selected < total; }, [selected, total]);
  return <input ref={ref} type="checkbox" aria-label="Select all shown users" disabled={disabled || total === 0} checked={total > 0 && selected === total} onChange={event => onChange(event.target.checked)} className="h-4 w-4 rounded border-zinc-300 text-brand-primary-600" />;
}

function SubscriptionBadge({ member }: { member: Member }) {
  const subscription = describeAdminUserSubscription(member);
  return <div className="space-y-1" title="Based on the saved workspace plan and Stripe subscription link. Live payment collection status is not checked here.">
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${subscription.tone === 'paid' ? 'bg-emerald-50 text-emerald-700' : subscription.tone === 'trial' ? 'bg-amber-50 text-amber-700' : 'bg-zinc-100 text-zinc-600'}`}>{subscription.label}</span>
    {subscription.label === 'Subscribed' && member.subscriptionRate && (
      <p className="text-xs text-zinc-600" title="Recurring rate on this account's Stripe subscription before discounts and tax">{member.subscriptionRate}</p>
    )}
    {subscription.label === 'Manual' && <p className="text-xs text-zinc-500">No expiration</p>}
    {subscription.trialDate && <p className="text-xs text-zinc-500">{subscription.trialDateLabel} {new Date(subscription.trialDate).toLocaleDateString()}</p>}
    {subscription.cancelAt && <p className="text-xs text-zinc-500">{new Date(subscription.cancelAt) > new Date() ? 'Cancels' : 'Ended'} {new Date(subscription.cancelAt).toLocaleDateString()}</p>}
  </div>;
}

export function AdminUsersTable({ members, viewerId, switched = false }: { members: Member[]; viewerId?: string; switched?: boolean }) {

  const router = useRouter();

  const [roleFilter, setRoleFilter] = useState('ALL');

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [isDeleting, setIsDeleting] = useState(false);

  const [generatedLinks, setGeneratedLinks] = useState<Map<string, { link: string; expiresAt: string }>>(new Map());

  const [generatingFor, setGeneratingFor] = useState<string | null>(null);
  const [showBulkConfirm, setShowBulkConfirm] = useState(false);
  const [updatingAccess, setUpdatingAccess] = useState<string | null>(null);


  const filteredMembers = useMemo(() => members.filter(member => roleFilter === 'ALL' || member.role === roleFilter), [members, roleFilter]);



  const pagination = useListPage(filteredMembers);
  const selectableMembers = pagination.visible;
  useEffect(() => {

    setSelectedIds((prev) => {

      const valid = new Set(selectableMembers.map((m) => m.id));

      const next = new Set<string>();

      prev.forEach((id) => {

        if (valid.has(id)) next.add(id);

      });

      return next;

    });

  }, [selectableMembers]);



  const toggleOne = (id: string, checked: boolean) => {

    setSelectedIds((prev) => {

      const next = new Set(prev);

      if (checked) next.add(id);

      else next.delete(id);

      return next;

    });

  };



  const toggleAll = (checked: boolean) => {

    if (!checked) {

      setSelectedIds(new Set());

      return;

    }

    setSelectedIds(new Set(selectableMembers.map((m) => m.id)));

  };



  const handleBulkDelete = async () => {

    if (isDeleting || !selectedIds.size) return;

    setIsDeleting(true);

    try {

      const ids = selectableMembers.filter(member => selectedIds.has(member.id)).map(member => member.id);
      if (!ids.length) return;

      const failed: { id: string; reason?: string }[] = [];

      for (const id of ids) {

        try {

          const res = await fetch(`/api/admin/users/${id}`, { method: 'DELETE' });

      if (!res.ok) {
        if (res.status === 404) continue;
        const text = await res.text();
        let reason: string | undefined = text;
        try {
          const json = JSON.parse(text);
          if (json) {
            reason = json?.error || json?.message || text;
          }
        } catch {
          // Leave reason as the raw text if JSON parsing fails
        }
        failed.push({ id, reason });
      }
        } catch (error) {

          failed.push({ id, reason: error instanceof Error ? error.message : 'Unknown error' });

        }

      }

      if (failed.length === 0) {

        setSelectedIds(new Set());

        router.refresh();

      } else {

        alert(

          `Some users could not be deleted (${failed.length}/${ids.length}).` +

            (failed[0]?.reason ? `\n\nFirst error: ${failed[0].reason}` : ''),

        );

        router.refresh();

      }

    } catch {

      alert('Failed to delete users.');

    } finally {

      setIsDeleting(false);

    }

  };



  const generateMagicLink = async (userId: string) => {

    setGeneratingFor(userId);

    try {

      const res = await fetch('/api/admin/generate-magic-link', {

        method: 'POST',

        headers: { 'Content-Type': 'application/json' },

        body: JSON.stringify({ userId }),

      });

      if (!res.ok) {

        alert('Failed to generate magic link');

        return;

      }

      const data = await res.json();

      setGeneratedLinks((prev) => new Map(prev).set(userId, {

        link: data.magicLink,

        expiresAt: data.expiresAt,

      }));

    } catch (error) {

      console.error('Error generating magic link:', error);

      alert('Failed to generate magic link');

    } finally {

      setGeneratingFor(null);

    }

  };



  const copyToClipboard = (text: string) => {

    navigator.clipboard.writeText(text);

    alert('Magic link copied to clipboard!');

  };



  const selectedMembers = selectableMembers.filter((m) => selectedIds.has(m.id));
  const selectedCount = selectedMembers.length;

  const hasOwner = selectedMembers.some((m) => m.role === 'OWNER');

  const bulkWarning = hasOwner

    ? `Delete ${selectedCount} user(s)? Deleting an owner will also remove their entire company and members.`

    : `Delete ${selectedCount} user(s)? This cannot be undone.`;



  const formatPlanTier = (tier?: string | null) => {
    if (!tier) return 'Unknown';

    const normalized = tier.trim().toUpperCase();

    if (normalized === 'PRO') return 'Pro';

    if (normalized === 'PRO_TRIAL') return 'Pro Trial';

    if (normalized === 'FREE') return 'Free';

    return normalized;
  };

  const updateAccess = async (member: Member, field: 'planTier' | 'role' | 'isConfirmed', value: string) => {
    const updateKey = `${member.id}:${field}`;
    setUpdatingAccess(updateKey);
    try {
      const confirmation = field === 'isConfirmed';
      const url = `/api/admin/users/${member.id}${confirmation ? '/confirmation' : ''}`;
      const res = await fetch(url, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(confirmation ? { isConfirmed: value === 'confirmed', email: member.email } : { [field]: value }),
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => null);
        throw new Error(payload?.error || 'Failed to update access.');
      }
      router.refresh();
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to update access.');
    } finally {
      setUpdatingAccess(null);
    }
  };

  const renderPlanControl = (member: Member) => {
    if (member.role !== 'OWNER') {
      return <span className="text-xs text-zinc-500">{formatPlanTier(member.planTier)}</span>;
    }

    return (
      <select
        aria-label={`Plan for ${member.name ?? member.email}`}
        value={(member.planTier ?? 'FREE').trim().toUpperCase()}
        disabled={isDeleting || member.isPlanStripeManaged || updatingAccess === `${member.id}:planTier`}
        onChange={(event) => updateAccess(member, 'planTier', event.target.value)}
        title={member.isPlanStripeManaged ? 'Managed by Stripe billing' : 'Pro grants manual access without Stripe and has no expiration. Pro Trial starts a new 30-day trial.'}
        className="rounded-lg border border-zinc-300 bg-white px-2 py-1 text-xs font-semibold text-zinc-700 disabled:cursor-not-allowed disabled:bg-zinc-100 disabled:text-zinc-400"
      >
        <option value="FREE">Free</option>
        <option value="PRO_TRIAL">Pro Trial</option>
        <option value="PRO">{member.isPlanStripeManaged ? 'Pro' : 'Pro (manual)'}</option>
      </select>
    );
  };

  const renderConfirmationControl = (member: Member) => {
    const label = member.isConfirmed ? 'Confirmed' : 'Unconfirmed';
    const color = member.isConfirmed ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700';
    if (switched || member.id === viewerId) return <span className={`rounded-full px-2 py-1 text-xs ${color}`}>{label}</span>;

    return (
      <select
        aria-label={`Account confirmation for ${member.email}`}
        value={member.isConfirmed ? 'confirmed' : 'unconfirmed'}
        disabled={isDeleting || updatingAccess !== null}
        onChange={event => updateAccess(member, 'isConfirmed', event.target.value)}
        className={`rounded-lg border px-2 py-1 text-xs font-semibold ${color}`}
      >
        <option value="confirmed">Confirmed</option>
        <option value="unconfirmed">Unconfirmed</option>
      </select>
    );
  };

  const renderRoleControl = (member: Member) => {
    if (member.role === 'OWNER' || member.role === 'SUPERADMIN') {
      return (
        <span className="inline-flex rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-semibold uppercase text-zinc-600">
          {member.role}
        </span>
      );
    }

    return (
      <select
        aria-label={`Role for ${member.name ?? member.email}`}
        value={member.role}
        disabled={isDeleting || updatingAccess === `${member.id}:role`}
        onChange={(event) => updateAccess(member, 'role', event.target.value)}
        className="rounded-lg border border-zinc-300 bg-white px-2 py-1 text-xs font-semibold uppercase text-zinc-700 disabled:cursor-not-allowed disabled:bg-zinc-100"
      >
        <option value="USER">User</option>
        <option value="ADMIN">Admin</option>
      </select>
    );
  };


  return (

    <div className="rounded-2xl border border-zinc-200 bg-white shadow-sm overflow-hidden">

      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-zinc-200 px-4 py-4">
        <label className="space-y-1 text-sm font-medium text-zinc-700"><span className="block">Role</span>
          <select aria-label="Filter users by role" value={roleFilter} disabled={isDeleting} onChange={event => { pagination.firstPage(); setRoleFilter(event.target.value); setSelectedIds(new Set()); }} className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm disabled:opacity-60">
            <option value="ALL">All roles</option><option value="OWNER">Owner</option><option value="ADMIN">Admin</option><option value="USER">User</option><option value="SUPERADMIN">Superadmin</option>
          </select>
        </label>
        <p className="text-sm text-zinc-500">{filteredMembers.length} matching users</p>
      </div>
      <div className="flex flex-wrap items-center gap-3 border-b border-zinc-200 bg-zinc-50 px-4 py-3">
        <label className="inline-flex items-center gap-2 text-sm text-zinc-700"><SelectAllUsers selected={selectedCount} total={selectableMembers.length} disabled={isDeleting} onChange={toggleAll} />Select all shown</label>
        <span aria-live="polite" className="text-sm text-zinc-600">{selectedCount} {selectedCount === 1 ? 'user' : 'users'} selected</span>
        {selectedCount > 0 && <>
          <button type="button" disabled={isDeleting} onClick={() => toggleAll(false)} className="text-sm underline disabled:opacity-60">Clear selection</button>
          <button type="button" disabled={isDeleting} onClick={() => setShowBulkConfirm(true)} className="ml-auto inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"><Trash2 aria-hidden="true" className="h-4 w-4" />{isDeleting ? 'Deleting...' : 'Delete selected'}</button>
        </>}
      </div>
      <ListPagination range={pagination.range} onChange={(page, size) => { setSelectedIds(new Set()); pagination.changePage(page, size); }} />
      {/* Mobile Card View */}

      <div className="space-y-4 md:hidden p-4">

        {selectableMembers.map((member) => {

          const isOwner = member.role === 'OWNER';



          return (

            <div key={member.id} className="rounded-lg border bg-white p-4 shadow-sm">

              <div className="flex items-start justify-between mb-3">

                <div className="flex min-w-0 items-start gap-3">
                  <input type="checkbox" aria-label={`Select ${member.name ?? member.email}`} checked={selectedIds.has(member.id)} disabled={isDeleting} onChange={event => toggleOne(member.id, event.target.checked)} className="mt-3 h-4 w-4 shrink-0 rounded border-zinc-300 text-brand-primary-600" />

                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-primary-700 text-sm font-semibold uppercase text-white">

                    {getInitials(member.name, member.email)}

                  </span>

                  <div>

                    <p className="font-semibold text-gray-900">{member.name ?? 'Unnamed'}</p>

                    <p className="break-all text-sm text-gray-600">{member.email}</p>
                    {member.phone && <a href={`tel:${member.phone.replace(/[^+0-9]/g, '')}`} className="text-sm text-brand-primary-700 hover:underline">{member.phone}</a>}

                    {member.company?.name && (

                      <p className="text-sm text-gray-500">{member.company.name}</p>

                    )}

                    <div className="mt-1 text-sm text-gray-500">Plan: {renderPlanControl(member)}</div>
                    <div className="mt-2"><SubscriptionBadge member={member} /></div>
                  </div>

                </div>

                <div className="text-right">

                  {renderRoleControl(member)}
                  {isOwner && (

                    <p className="mt-1 text-xs font-medium text-amber-700">Owner</p>

                  )}

                </div>

              </div>



              <div className="text-sm text-gray-600 mb-4">

                <p>

                  Account confirmation:{' '}

                  {renderConfirmationControl(member)}

                </p>

              </div>



              <div className="flex flex-wrap gap-2">

                {!switched && member.id !== viewerId && member.isConfirmed && (<button

                  onClick={() => generateMagicLink(member.id)}

                  disabled={generatingFor === member.id}

                  className="inline-flex items-center gap-1 rounded border border-brand-primary-200 bg-white px-3 py-1.5 text-sm text-brand-primary-600 hover:bg-brand-primary-50 disabled:opacity-50"

                >

                  <LinkIcon size={14} />

                  Magic Link

                </button>)}

                {!switched && member.id !== viewerId && <ImpersonateUserButton userId={member.id} userName={member.name || member.email} />}

                <DeleteUserButton

                  userId={member.id}

                  userName={member.name ?? member.email}

                  role={member.role}

                />

              </div>



              {generatedLinks.has(member.id) && (

                <div className="mt-3 rounded bg-brand-primary-50 p-3 text-xs">

                  <input

                    type="text"

                    readOnly

                    value={generatedLinks.get(member.id)!.link}

                    className="w-full rounded border border-brand-primary-200 bg-white px-2 py-1 font-mono text-xs"

                    onClick={(e) => e.currentTarget.select()}

                  />

                  <div className="mt-2 flex items-center justify-between">

                    <button

                      onClick={() => copyToClipboard(generatedLinks.get(member.id)!.link)}

                      className="rounded bg-brand-primary-600 px-3 py-1 text-white hover:bg-brand-primary-700"

                    >

                      Copy

                    </button>

                    <span className="text-brand-primary-700">

                      Expires: {new Date(generatedLinks.get(member.id)!.expiresAt).toLocaleString()}

                    </span>

                  </div>

                </div>

              )}

            </div>

          );

        })}

      </div>



      {selectableMembers.length === 0 && <p className="p-6 text-center text-sm text-zinc-500 md:hidden">No users match this role filter.</p>}

      {/* Desktop Table View */}

      <div className="hidden md:block rounded-2xl border border-zinc-200 bg-white shadow-sm">

        <div className="relative min-w-0">

          <RecordTable columns={['Select', 'Name', 'Account confirmation', 'Company', 'Plan', 'Role', 'Actions']} optional={['Company']} className="w-full">

            <thead className="sticky top-0 z-10 border-b border-zinc-200 bg-zinc-50">

              <tr>
                <th scope="col" className="w-12 px-4 py-3 text-left"><SelectAllUsers selected={selectedCount} total={selectableMembers.length} disabled={isDeleting} onChange={toggleAll} /></th>

              <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500">

                Name

              </th>

              <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500">

                Account confirmation

              </th>



              <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500">

                Company

              </th>

              <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500">

                Plan

              </th>


              <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500">

                Role

              </th>



              <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500">

                Actions

              </th>

              </tr>

            </thead>

            <tbody className="divide-y divide-zinc-100 bg-white">

            {selectableMembers.map((member) => {

              const isOwner = member.role === 'OWNER';



              return (

                <tr key={member.id} className={`hover:bg-zinc-50 ${isOwner ? 'bg-amber-50/50' : ''}`}>
                  <td className="px-4 py-4 text-left">

                    <input

                      type="checkbox"
                      disabled={isDeleting}

                      aria-label={`Select ${member.name ?? member.email}`}

                      checked={selectedIds.has(member.id)}

                      onChange={(e) => toggleOne(member.id, e.target.checked)}

                      className="h-4 w-4 rounded border-zinc-300 text-brand-primary-600 focus:ring-brand-primary-500"

                    />

                  </td>

                  <td className="px-6 py-4">

                    <div className="flex items-center gap-3">

                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-primary-700 text-xs font-semibold uppercase text-white">

                        {getInitials(member.name, member.email)}

                      </span>

                      <div className="min-w-0">
                        <strong>{member.name ?? 'Unnamed'}</strong>
                        <a className="block break-all text-sm" href={`mailto:${member.email}`}>{member.email}</a>
                        {member.phone && <a className="block text-sm" href={`tel:${member.phone.replace(/[^+0-9]/g, '')}`}>{member.phone}</a>}
                      </div>

                    </div>

                  </td>

                  <td className="px-6 py-4 text-sm">

                    {renderConfirmationControl(member)}

                  </td>



                  <td className="px-6 py-4 text-sm text-zinc-600">

                    {member.role === 'OWNER' ? member.company?.name ?? '—' : '—'}

                  </td>

                  <td className="px-6 py-4">

                    <div className="space-y-2">{renderPlanControl(member)}<SubscriptionBadge member={member} /></div>
                  </td>

                  <td className="px-6 py-4">

                    {renderRoleControl(member)}
                  </td>



                  <td className="px-6 py-4">

                    <div className="flex items-center gap-2">

                      {!switched && member.id !== viewerId && <ImpersonateUserButton userId={member.id} userName={member.name || member.email} />}
                      <details><summary>More actions</summary><div className="flex flex-wrap gap-2 p-2">{!switched && member.id !== viewerId && member.isConfirmed && (<button

                        onClick={() => generateMagicLink(member.id)}

                        disabled={generatingFor === member.id}

                        className="rounded border border-brand-primary-200 bg-white p-1.5 text-brand-primary-600 hover:bg-brand-primary-50 disabled:opacity-50"

                        title="Generate magic login link"

                      >

                        <LinkIcon size={16} />

                      </button>)}

                      

                      <DeleteUserButton

                        userId={member.id}

                        userName={member.name ?? member.email}

                        role={member.role}

                      /></div></details>

                    </div>

                  </td>



                </tr>

              );

            })}

            {selectableMembers.length === 0 && (

              <tr>

                <td colSpan={7} className="py-10 text-center text-sm text-zinc-500">
                  No users match this role filter.

                </td>

              </tr>

            )}

            </tbody>

          </RecordTable>

        </div>

      </div>



      <ConfirmationModal

        isOpen={showBulkConfirm}

        onClose={() => setShowBulkConfirm(false)}

        onConfirm={handleBulkDelete}

        title="Delete users?"

        message={bulkWarning}

        confirmText="Delete"

        cancelText="Cancel"

      />



      {/* Magic links section (shared) */}

      {generatedLinks.size > 0 && (

        <div className="border-t border-zinc-200 p-4">

          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">Generated Magic Links</p>

          <div className="space-y-3">

            {Array.from(generatedLinks.entries()).map(([userId, { link, expiresAt }]) => {

              const member = members.find((m) => m.id === userId);

              return (

                <div key={userId} className="rounded-lg bg-brand-primary-50 p-3">

                  <p className="text-xs font-medium text-brand-primary-800 mb-1">

                    {member?.name || member?.email}

                  </p>

                  <div className="flex flex-wrap items-center gap-2">

                    <input

                      type="text"

                      readOnly

                      value={link}

                      className="flex-1 min-w-0 rounded border border-brand-primary-200 bg-white px-3 py-1.5 text-xs font-mono"

                      onClick={(e) => e.currentTarget.select()}

                    />

                    <button

                      onClick={() => copyToClipboard(link)}

                      className="rounded bg-brand-primary-600 px-4 py-1.5 text-xs text-white hover:bg-brand-primary-700"

                    >

                      Copy

                    </button>

                    <span className="text-xs text-brand-primary-700">

                      Expires: {new Date(expiresAt).toLocaleString()}

                    </span>

                  </div>

                </div>

              );

            })}

          </div>

        </div>

      )}

    </div>

  );

}

