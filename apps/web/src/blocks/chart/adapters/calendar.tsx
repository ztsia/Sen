import { Chart } from '../chart';
import type { CalendarChart } from '../types';

/**
 * The sequential ramp: a cycle's days, shaded from least to most spent. A day with nothing in it is the
 * lowest step, and days still to come are an outline.
 */
export function SpendCalendar({ spent, days, label }: { spent: (number | undefined)[]; days: number; label: string }) {
  const description: CalendarChart = {
    kind: 'calendar',
    title: 'Spending each day of the cycle',
    takeaway: '',
    unit: 'sen',
    days: Array.from({ length: days }, (_, i) => spent[i]),
    label,
  };
  return <Chart description={description} table={false} />;
}
