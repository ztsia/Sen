// The old column bars (Insights' cycles and weeks, the year), drawn by the one chart (B08, U3): the same name
// and props, so the screens stay as they are, and each screen still brings its own table.
import { formatSen } from '@sen/core/money';
import { Chart } from '../chart';
import type { BarChart, Unit } from '../types';

export interface Column {
  label: string;
  /** What the axis shows when the label is long (`Oct` for `October`). */
  short?: string;
  value: number;
}

/**
 * Focus and context: one bar for each cycle, week or month, the last in the accent (this one) and the
 * rest in the grey, with an optional dashed reference line (a median, a limit). One recessive axis, its
 * labels only. `format` says a value in words: ringgit for sen, a plain count for a week's.
 */
export function ColumnBars({
  columns,
  format,
  reference,
  name,
}: {
  columns: Column[];
  format: (value: number) => string;
  reference?: { value: number; label: string };
  /** What a bar counts, for the tooltip: `Saved`, `Spent`. */
  name: string;
}) {
  // the chart reads a unit, not a formatter: ringgit where the screen formats sen, a plain count otherwise
  const unit: Unit = format(1000) === formatSen(1000) ? 'sen' : 'count';
  const description: BarChart = {
    kind: 'bar',
    title: name,
    takeaway: '',
    unit,
    x: columns.map((c) => c.label),
    xShort: columns.map((c) => c.short ?? c.label),
    series: [{ key: 'value', label: name, role: 'accent', values: columns.map((c) => c.value) }],
    highlight: columns.length ? columns.length - 1 : undefined,
    reference: reference ? { value: reference.value, label: reference.label } : undefined,
  };
  return <Chart description={description} table={false} />;
}
