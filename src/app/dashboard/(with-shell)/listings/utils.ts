export const listingStatusClasses: Record<string, string> = {
  DRAFT: 'bg-zinc-100 text-zinc-700',
  PUBLISHED: 'bg-emerald-100 text-emerald-800',
  PAUSED: 'bg-amber-100 text-amber-800',
  CLOSED: 'bg-zinc-100 text-zinc-700',
  SOLD: 'bg-sky-100 text-sky-800',
  EXPIRED: 'bg-rose-100 text-rose-800',
};

export const inventoryStatusClasses: Record<string, string> = {
  DRAFT: 'bg-zinc-100 text-zinc-700',
  ACTIVE: 'bg-emerald-100 text-emerald-800',
  ARCHIVED: 'bg-zinc-100 text-zinc-700',
  SOLD: 'bg-sky-100 text-sky-800',
};

export const visibilityClasses: Record<string, string> = {
  PRIVATE: 'bg-zinc-100 text-zinc-700',
  LINK_ONLY: 'bg-indigo-100 text-indigo-800',
  EMBEDDED: 'bg-cyan-100 text-cyan-800',
  PUBLIC: 'bg-emerald-100 text-emerald-800',
};
