import { describe, expect, it } from 'vitest';
import { addDays } from '@sen/core/cycles';
import { dateLabel, dayOfMonth, weekdayOffset } from './data';

describe('calendar dates', () => {
  it('a Monday is offset 0 and a Sunday offset 6 in a Monday-first grid', () => {
    expect(weekdayOffset('2026-12-07')).toBe(0);
    expect(weekdayOffset('2026-12-06')).toBe(6);
  });
  it('a day plus some days crosses months and years', () => {
    expect(addDays('2026-12-15', 30)).toBe('2027-01-14');
  });
  it('a cycle crossing 28 February in a leap year numbers 29 February', () => {
    const start = '2028-02-27';
    expect(dayOfMonth(addDays(start, 2))).toBe('29');
    expect(dateLabel(addDays(start, 2))).toBe('29 Feb');
  });
  it('a label reads the weekday, the day and the month, with no leading zero', () => {
    expect(dateLabel('2026-12-07', true)).toBe('Mon 7 Dec');
    expect(dateLabel('2026-12-07')).toBe('7 Dec');
    expect(dayOfMonth('2026-12-05')).toBe('5');
  });
});
