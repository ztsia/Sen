import type { CalendarChart } from '../types';

/** Each day of a cycle, in integer sen; undefined for a day still to come. */
export const examples: Record<string, CalendarChart> = {
  'cycle with days still to come': {
    kind: 'calendar',
    title: 'Spending each day of the cycle',
    takeaway: 'The most spent in a day is RM88.10, on day 12.',
    unit: 'sen',
    days: [4500, 0, 1200, 8800, 2300, 0, 1500, 6400, 3900, 0, 2700, 8810, ...Array<undefined>(19).fill(undefined)],
    label: 'Each day of the cycle, shaded by spending',
  },
  'with a streak of quiet days': {
    kind: 'calendar',
    title: 'Spending each day of the cycle',
    takeaway: 'Days 7 to 10 were all RM10.00 or less.',
    unit: 'sen',
    days: [
      5200,
      0,
      800,
      0,
      1200,
      9400,
      0,
      600,
      0,
      300,
      14500,
      2200,
      0,
      700,
      3100,
      0,
      900,
      6100,
      2800,
      1500,
      ...Array<undefined>(11).fill(undefined),
    ],
    label: 'Each day of the cycle, shaded by spending; quiet streaks marked',
    streakBelow: 1000,
  },
};
