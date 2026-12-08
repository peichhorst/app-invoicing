export type ListQuery = { page?: string | string[]; pageSize?: string | string[] };

export function listWindow(total: number, requestedPage: number, requestedSize: number) {
  const size = [25, 50, 100].includes(requestedSize) ? requestedSize : 25;
  const pages = Math.max(1, Math.ceil(total / size));
  const page = Math.min(pages, Math.max(1, Number.isSafeInteger(requestedPage) ? requestedPage : 1));
  return { total, size, pages, page, start: (page - 1) * size, end: Math.min(total, page * size) };
}

export function queryWindow(total: number, query?: ListQuery) {
  return listWindow(total, Number(query?.page), Number(query?.pageSize));
}
