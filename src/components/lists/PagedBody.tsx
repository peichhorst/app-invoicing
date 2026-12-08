'use client';

import { Children, useMemo, type ComponentProps } from 'react';
import { ListPagination, useListPage } from './ListPagination';

/** Paginate independent rows of a read-only list after the caller filters them. */
export function PagedBody({ children, ...props }: ComponentProps<'tbody'>) {
  const rows = useMemo(() => Children.toArray(children), [children]);
  const { range, visible, changePage } = useListPage(rows);
  return <>
    <tbody {...props}>{visible}</tbody>
    {range.total > 25 && <tfoot><tr><td colSpan={100}><ListPagination range={range} onChange={changePage} /></td></tr></tfoot>}
  </>;
}
