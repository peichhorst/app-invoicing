const validCalendarDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
};

/** Keep the date picker aligned with the browser's displayed local calendar date. */
export function paidDateInputValue(iso?: string | null): string {
  if (!iso) return '';
  if (validCalendarDate(iso)) return iso;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/** Noon local time avoids midnight/date shifts when recording a calendar payment date. */
export function paidDateInputToIso(value: string): string {
  if (!validCalendarDate(value)) throw new Error('Choose a valid paid date.');
  return new Date(`${value}T12:00:00`).toISOString();
}

/** Validate dates from both current ISO clients and date-only API callers. */
export function parsePaidDate(value: unknown): Date | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  const text = value.trim();
  if (!validCalendarDate(text.slice(0, 10))) return null;
  if (text.length !== 10 && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(text)) return null;
  const date = new Date(text.length === 10 ? `${text}T12:00:00Z` : text);
  return Number.isNaN(date.getTime()) ? null : date;
}
