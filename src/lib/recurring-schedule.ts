/** Calculate the next supported billing date, clamping short months and leap years. */
export function nextRecurringOccurrence(from: Date, interval: string, dayOfMonth?: number | null, dayOfWeek?: number | null): Date {
  if (Number.isNaN(from.getTime())) throw new Error('Invalid recurring date');
  const next = new Date(from);
  switch (interval.toLowerCase()) {
    case 'day': next.setDate(next.getDate() + 1); return next;
    case 'week': {
      const current = next.getDay() || 7;
      const target = dayOfWeek == null ? current : Math.min(7, Math.max(1, dayOfWeek));
      let days = target - current;
      if (days <= 0) days += 7;
      next.setDate(next.getDate() + days);
      return next;
    }
    case 'month': case 'quarter': case 'year': {
      const months = interval.toLowerCase() === 'year' ? 12 : interval.toLowerCase() === 'quarter' ? 3 : 1;
      const day = Math.min(31, Math.max(1, dayOfMonth ?? next.getDate()));
      next.setDate(1);
      next.setMonth(next.getMonth() + months);
      const last = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
      next.setDate(Math.min(day, last));
      return next;
    }
    default: throw new Error(`Invalid interval: ${interval}`);
  }
}
