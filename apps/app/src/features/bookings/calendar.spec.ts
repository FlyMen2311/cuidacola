import { describe, expect, it } from 'vitest';

import { canTap, chosen, countOf, period, type Range, shortPeriod, tap, weeksOf } from './calendar';

// 2027-03-01 is a Monday. This sitter does not work weekends.
const rules = { nights: true, weekdays: [1, 2, 3, 4, 5], today: '2027-03-01' };
const empty: Range = { from: null, to: null };

describe('calendar', () => {
  it('lays a month out in weeks starting on Monday', () => {
    const weeks = weeksOf('2027-04');
    expect(weeks[0]).toEqual([
      null,
      null,
      null,
      '2027-04-01',
      '2027-04-02',
      '2027-04-03',
      '2027-04-04',
    ]);
    expect(weeks.flat().filter(Boolean)).toHaveLength(30);
  });

  it('takes an arrival and then a departure', () => {
    const started = tap('2027-03-02', empty, rules);
    expect(chosen(started, true)).toBeNull();
    const done = tap('2027-03-04', started, rules);
    expect(chosen(done, true)).toEqual({ from: '2027-03-02', to: '2027-03-04' });
    expect(countOf({ from: '2027-03-02', to: '2027-03-04' }, true)).toBe(2);
  });

  it('lets someone leave on a day the sitter does not work, but not sleep it', () => {
    const friday = tap('2027-03-05', empty, rules);
    expect(canTap('2027-03-06', friday, rules)).toBe(true);
    expect(canTap('2027-03-07', friday, rules)).toBe(false);
    expect(tap('2027-03-08', friday, rules)).toEqual({ from: '2027-03-08', to: null });
  });

  it('is happy with a single day for walks', () => {
    const walks = { ...rules, nights: false };
    const one = tap('2027-03-02', empty, walks);
    expect(chosen(one, false)).toEqual({ from: '2027-03-02', to: '2027-03-02' });
    expect(countOf({ from: '2027-03-02', to: '2027-03-03' }, false)).toBe(2);
  });

  it('refuses the past and days off', () => {
    expect(canTap('2027-02-26', empty, rules)).toBe(false);
    expect(canTap('2027-03-06', empty, rules)).toBe(false);
  });
});

it('a date says its day of the week, once or for each end, also over a new year', () => {
  expect(period('2026-12-28', '2026-12-28')).toBe('lun, 28 dic');
  expect(period('2026-12-28', '2026-12-30')).toBe('lun, 28 dic – mié, 30 dic');
  expect(period('2026-12-30', '2027-01-02')).toBe('mié, 30 dic – sáb, 2 ene');
});

it('the panel of the team keeps the short dates', () => {
  expect(shortPeriod('2026-12-28', '2026-12-30')).toBe('28 dic – 30 dic');
});
