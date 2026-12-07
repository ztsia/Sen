import { Chart } from '../chart';
import type { SparkChart } from '../types';

export interface PaceSparkProps {
  thisCycle: number[];
  lastCycle: number[] | null;
  days: number;
}

/**
 * Home's pace card (D129): this cycle's running spend in the accent against the last cycle's in the grey,
 * across the whole cycle, so where the accent line stops is today.
 */
export function PaceSpark({ thisCycle, lastCycle, days }: PaceSparkProps) {
  const description: SparkChart = {
    kind: 'spark',
    title: 'Spending pace this cycle against last',
    takeaway: '',
    unit: 'sen',
    points: thisCycle.map((value, i) => ({ label: `Day ${i + 1}`, value })),
    context: lastCycle ?? undefined,
    length: days,
  };
  return <Chart description={description} table={false} decorative />;
}

export interface SparklineProps {
  points: { label: string; value: number }[];
  format: (v: number) => string;
}

/**
 * A small line of a figure over time, the accent, with its two ends named in words and no axis: the ends
 * carry the numbers, and the table behind it carries the rest.
 */
export function Sparkline({ points, format }: SparklineProps) {
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last) return null;
  // a description carries a unit, not a formatter: the one caller reads money, so the figures are sen
  const description: SparkChart = {
    kind: 'spark',
    title: 'Average meal by cycle',
    takeaway: '',
    unit: 'sen',
    points,
  };
  return (
    <div className="flex flex-col gap-1">
      <Chart description={description} table={false} />
      <div className="flex justify-between gap-3 text-xs text-muted-foreground">
        <span>
          {first.label} <span className="num">{format(first.value)}</span>
        </span>
        <span>
          {last.label} <span className="num font-semibold text-foreground">{format(last.value)}</span>
        </span>
      </div>
    </div>
  );
}
