/** Dates travel as 'YYYY-MM-DD'; arithmetic is done at noon UTC, clear of any clock change. */
const at = (date: string) => new Date(`${date}T12:00:00Z`);

export const addDays = (date: string, days: number) => {
  const moved = at(date);
  moved.setUTCDate(moved.getUTCDate() + days);
  return moved.toISOString().slice(0, 10);
};

/** Whole days from one date to another: negative when `to` is earlier. Noon UTC, so a clock change never counts. */
export const daysBetween = (from: string, to: string) =>
  Math.round((+at(to) - +at(from)) / 86_400_000);

export const isDate = (text: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(+at(text)) && addDays(text, 0) === text;

/** 1 is Monday, as in ISO 8601. */
export const weekday = (date: string) => at(date).getUTCDay() || 7;

/** The service is sold in Spain: "today" is the day it is in Madrid. */
export const today = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(now);

/** The hour it is in Madrid, 0 to 23. */
export const madridHour = (now = new Date()) =>
  Number(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Madrid',
      hour: '2-digit',
      hourCycle: 'h23',
    }).format(now),
  );

/** The last second of a day in Madrid. The clocks change at 01:00 UTC, so midnight is always on the old time. */
export function endOfDay(date: string): Date {
  const midnightUtc = new Date(`${addDays(date, 1)}T00:00:00Z`);
  return new Date(midnightUtc.getTime() - madridHour(midnightUtc) * 3_600_000 - 1000);
}
