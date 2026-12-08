import { describe, expect, it } from 'vitest';
import { queryWindow } from '@/lib/list-pagination';

describe('list pagination', () => {
  it('uses 25 rows for invalid or missing page options', () => {
    expect(queryWindow(64, { page: '-1', pageSize: '9999' })).toMatchObject({ page: 1, size: 25, start: 0, end: 25 });
    expect(queryWindow(64)).toMatchObject({ page: 1, size: 25 });
  });
  it('keeps the last remaining page visible after filtering or deletion', () => {
    expect(queryWindow(51, { page: '7', pageSize: '50' })).toMatchObject({ page: 2, start: 50, end: 51 });
  });
  it('handles an empty list and exact 100-row boundaries', () => {
    expect(queryWindow(0)).toMatchObject({ page: 1, pages: 1, start: 0, end: 0 });
    expect(queryWindow(200, { page: '2', pageSize: '100' })).toMatchObject({ pages: 2, start: 100, end: 200 });
  });
});
