'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { listWindow } from '@/lib/list-pagination';

type Window = ReturnType<typeof listWindow>;
type Change = (page: number, size: number) => void;

export function ListPagination({ range, onChange }: { range: Window; onChange: Change }) {
  if (range.total <= 25) return null;
  return <nav aria-label="List pagination" className="my-3 flex flex-wrap items-center gap-3 text-sm">
    <label>Rows per page <select className="rounded border bg-white p-1" value={range.size}
      onChange={event => onChange(1, Number(event.target.value))}>
      {[25, 50, 100].map(size => <option key={size}>{size}</option>)}
    </select></label>
    <span aria-live="polite">{range.start + 1}–{range.end} of {range.total}</span>
    <button type="button" className="rounded border px-2 py-1 disabled:opacity-40" disabled={range.page <= 1} onClick={() => onChange(range.page - 1, range.size)}>Previous</button>
    <button type="button" className="rounded border px-2 py-1 disabled:opacity-40" disabled={range.page >= range.pages} onClick={() => onChange(range.page + 1, range.size)}>Next</button>
  </nav>;
}

export function QueryPagination({ range }: { range: Window }) {
  const router = useRouter();
  return <ListPagination range={range} onChange={(page, size) => {
    const url = new URL(window.location.href);
    url.searchParams.set('page', String(page));
    url.searchParams.set('pageSize', String(size));
    router.push(url.pathname + url.search, { scroll: false });
  }} />;
}

export function useListPage<T>(items: readonly T[]) {
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(25);
  const range = listWindow(items.length, page, size);
  const visible = useMemo(() => items.slice(range.start, range.end), [items, range.start, range.end]);
  function changePage(next: number, nextSize: number) {
    setPage(next);
    setSize(nextSize);
  }
  return { visible, range, changePage, firstPage: () => setPage(1) };
}
