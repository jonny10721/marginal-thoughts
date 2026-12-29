const DAY = 86_400_000;

export function friendlyDate(at: number, now = Date.now()): string {
  const date = new Date(at);
  const today = new Date(now);
  const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((midnight(today) - midnight(date)) / DAY);
  const time = timeOfDay(at);
  if (days === 0) return `Today, ${time}`;
  if (days === 1) return `Yesterday, ${time}`;
  return date.toLocaleDateString(undefined, {
    month: 'long',
    day: 'numeric',
    ...(date.getFullYear() !== today.getFullYear() && { year: 'numeric' }),
  });
}

/** The date at the top of a page, such as "Monday, December 28". */
export function dateline(at: number, now = Date.now()): string {
  const date = new Date(at);
  return date.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    ...(date.getFullYear() !== new Date(now).getFullYear() && { year: 'numeric' }),
  });
}

/** Complete on its own, for a file that may be read years from now. */
export const fullDate = (at: number) =>
  `${new Date(at).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })}, ${timeOfDay(at)}`;

export function monthName(at: number, now = Date.now()): string {
  const date = new Date(at);
  return date.toLocaleDateString(undefined, {
    month: 'long',
    ...(date.getFullYear() !== new Date(now).getFullYear() && { year: 'numeric' }),
  });
}

export const weekday = (at: number) =>
  new Date(at).toLocaleDateString(undefined, { weekday: 'short' });

export const timeOfDay = (at: number) =>
  new Date(at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

/** Local calendar date as YYYY-MM-DD. */
export function isoDay(at: number): string {
  const d = new Date(at);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
