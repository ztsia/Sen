// The old parts bar (fixed costs · spent · left, and food's two parts), drawn by the one chart as a row of
// stacked parts (B08, U3): the same name and props, with the legend that names each part's amount.
import { Chart } from '../chart';
import { foldParts, type Part } from '../parts';
import { seriesRole } from '../roles';
import type { StackedBarChart } from '../types';

/** Separate series: one bar split into its parts, in the chart's own order (fixed costs · spent · left). */
export function PartsBar({ parts, label }: { parts: Part[]; label: string }) {
  // the fold keeps each part's place in the palette, so a part keeps its colour when the numbers change
  const folded = foldParts(parts);
  const description: StackedBarChart = {
    kind: 'stackedBar',
    title: label,
    takeaway: '',
    unit: 'sen',
    row: true,
    legend: 'amounts',
    x: [label],
    series: folded.map((p, i) => ({ key: p.key, label: p.label, role: seriesRole(i), values: [p.sen] })),
  };
  return <Chart description={description} table={false} />;
}
