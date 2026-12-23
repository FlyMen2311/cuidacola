/** Days travel as 'YYYY-MM-DD'; noon UTC keeps the arithmetic clear of clock changes. */
const at = (day: string) => new Date(`${day}T12:00:00Z`);
const text = (date: Date) => date.toISOString().slice(0, 10);

export function addDays(day: string, days: number) {
  const moved = at(day);
  moved.setUTCDate(moved.getUTCDate() + days);
  return text(moved);
}

/** 1 is Monday. */
export const weekday = (day: string) => at(day).getUTCDay() || 7;

const madridDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' });

export const today = (now = new Date()) => madridDay.format(now);

export function addMonths(month: string, months: number) {
  const date = at(`${month}-01`);
  date.setUTCMonth(date.getUTCMonth() + months);
  return text(date).slice(0, 7);
}

/** The weeks of a month, Monday first, with null where another month would show. */
export function weeksOf(month: string): (string | null)[][] {
  const first = `${month}-01`;
  const cells: (string | null)[] = Array(weekday(first) - 1).fill(null);
  for (let day = first; day.startsWith(month); day = addDays(day, 1)) cells.push(day);
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}

export interface Range {
  from: string | null;
  to: string | null;
}

export interface Rules {
  /** Boarding counts nights, so the departure day need not be one the sitter can do. */
  nights: boolean;
  weekdays: number[];
  today: string;
}

const free = (day: string, { weekdays, today }: Rules) =>
  day >= today && day <= addDays(today, 365) && weekdays.includes(weekday(day));

/** Whether `end` can close a stay that starts on `from`. */
function closes(from: string, end: string, rules: Rules) {
  if (end < from || (rules.nights && end === from)) return false;
  const last = rules.nights ? addDays(end, -1) : end;
  for (let day = from, count = 0; day <= last; day = addDays(day, 1), count++) {
    if (count >= 60 || !free(day, rules)) return false;
  }
  return true;
}

export function canTap(day: string, { from, to }: Range, rules: Rules) {
  return free(day, rules) || (from !== null && to === null && closes(from, day, rules));
}

/** First tap starts, second one ends; anything that cannot end the stay starts a new one. */
export function tap(day: string, range: Range, rules: Rules): Range {
  const { from, to } = range;
  if (from && !to && closes(from, day, rules)) return { from, to: day };
  return free(day, rules) ? { from: day, to: null } : range;
}

/** The stay that is chosen so far, if it is complete. One day is enough for visits and walks. */
export function chosen({ from, to }: Range, nights: boolean) {
  if (!from || (nights && !to)) return null;
  return { from, to: to ?? from };
}

export function countOf({ from, to }: { from: string; to: string }, nights: boolean) {
  const days = Math.round((+at(to) - +at(from)) / 86_400_000);
  return nights ? days : days + 1;
}

// The calendar asks for a name per day on every render: these are built once.
const formatter = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('es-ES', { ...options, timeZone: 'UTC' });
const short = formatter({ day: 'numeric', month: 'short' });
const shortWithName = formatter({ weekday: 'short', day: 'numeric', month: 'short' });
const long = formatter({ weekday: 'long', day: 'numeric', month: 'long' });
const monthAndYear = formatter({ month: 'long', year: 'numeric' });

/** A moment, as people in Madrid read it: "13 de diciembre, 18:30". */
const moment = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/Madrid',
});
export const shownMoment = (iso: string) => moment.format(new Date(iso));

export const shortDay = (day: string) => short.format(at(day));
export const longDay = (day: string) => long.format(at(day));
export function monthName(month: string) {
  const name = monthAndYear.format(at(`${month}-01`));
  return name.charAt(0).toUpperCase() + name.slice(1);
}

const fromTo = (write: (day: string) => string) => (from: string, to: string) =>
  from === to ? write(from) : `${write(from)} – ${write(to)}`;

/** "lun, 28 dic – mié, 30 dic": whoever books or cares thinks in days of the week (spec 043). */
export const period = fromTo((day) => shortWithName.format(at(day)));
/** "28 dic – 30 dic": for the team's panel, where the date only says which booking it is. */
export const shortPeriod = fromTo(shortDay);
