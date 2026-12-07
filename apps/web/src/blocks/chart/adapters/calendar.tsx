import { Chart } from '../chart';
import type { CalendarChart } from '../types';

/**
 * The sequential ramp: a cycle's days, shaded from least to most spent. A day with nothing in it is the
 * lowest step, and days still to come are an outline. With `start` the days sit on a Monday-first grid.
 */
export function SpendCalendar({
  spent,
  days,
  label,
  start,
}: {
  spent: (number | undefined)[];
  days: number;
  label: string;
  start?: string;
}) {
  const description: CalendarChart = {
    kind: 'calendar',
    title: 'Spending each day of the cycle',
    takeaway: '',
    unit: 'sen',
    days: Array.from({ length: days }, (_, i) => spent[i]),
    label,
    start,
  };
  return <Chart description={description} table={false} />;
}
