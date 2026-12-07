import { Chart } from '../chart';
import type { LineChart } from '../types';

/** Focus and context: this cycle (the accent) against last cycle (the grey), spent by each day. */
export function PaceChart({
  thisCycle,
  lastCycle,
  days,
  income,
}: {
  thisCycle: number[];
  lastCycle: number[];
  days: number;
  income?: number;
}) {
  const today = thisCycle.length;
  const description: LineChart = {
    kind: 'line',
    title: 'Spending pace this cycle against last',
    takeaway: '',
    unit: 'sen',
    x: Array.from({ length: days }, (_, i) => `Day ${i + 1}`),
    xShort: Array.from({ length: days }, (_, i) =>
      i + 1 === today ? 'Today' : i + 1 === days ? 'Payday' : `Day ${i + 1}`,
    ),
    xTicks: [0, today - 1, days - 1],
    series: [
      {
        key: 'thisCycle',
        label: 'This cycle',
        role: 'accent',
        values: Array.from({ length: days }, (_, i) => thisCycle[i] ?? null),
      },
      {
        key: 'lastCycle',
        label: 'Last cycle',
        role: 'context',
        values: Array.from({ length: days }, (_, i) => lastCycle[i] ?? null),
      },
    ],
    reference: income ? { value: income, label: 'Income' } : undefined,
    mark: today - 1,
  };
  return <Chart description={description} table={false} />;
}
