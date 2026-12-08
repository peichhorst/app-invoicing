'use client';

import { useId, type ComponentProps } from 'react';

type Props = ComponentProps<'table'> & {
  columns: string[];
  optional?: string[];
};

/** Use the same headers for a full-width table and for labels on narrow cards. */
export function RecordTable({ columns, optional = [], children, ...props }: Props) {
  const id = 'records-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const rules = columns.map((column, index) => {
    const cell = `#${id} > table > tbody > tr > td:nth-child(${index + 1}):not([colspan])`;
    const header = `#${id} > table > thead > tr > th:nth-child(${index + 1})`;
    const label = JSON.stringify(column);
    const cardLabel = `@container (max-width: 53rem) { ${cell}::before { content: ${label}; display:block; font-weight:600; color:#52525b } }`;
    if (!optional.includes(column)) return cardLabel;
    const hidden = `#${id}:not(:has([data-choice="${index}"]:checked))`;
    return cardLabel + ` ${cell.replace('#' + id, hidden)}, ${header.replace('#' + id, hidden)} {display:none}`;
  });
  return <div id={id} className="record-list">
    {optional.some(column => columns.includes(column)) && <details className="border-b px-3 py-2 text-sm">
      <summary className="w-fit cursor-pointer">Columns</summary>
      <div className="mt-2 flex flex-wrap gap-4">{columns.map((column, index) => optional.includes(column) &&
        <label key={column}><input className="mr-1" type="checkbox" data-choice={index} />{column}</label>
      )}</div>
    </details>}
    <style>{rules.join('\n')}</style>
    <table {...props}>{children}</table>
  </div>;
}
