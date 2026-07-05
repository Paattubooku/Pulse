/**
 * Date utilities for filtering and summary endpoints.
 */

export function parseDateRange(url: URL): { start: Date | null; end: Date | null } {
  const startStr = url.searchParams.get("start") || url.searchParams.get("from");
  const endStr = url.searchParams.get("end") || url.searchParams.get("to");

  let start: Date | null = null;
  let end: Date | null = null;

  if (startStr) {
    start = new Date(startStr);
    if (isNaN(start.getTime())) start = null;
  }
  if (endStr) {
    end = new Date(endStr);
    if (isNaN(end.getTime())) end = null;
  }

  return { start, end };
}

export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function endOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

export function startOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday start
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function startOfMonth(date: Date): Date {
  const d = new Date(date);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
}
