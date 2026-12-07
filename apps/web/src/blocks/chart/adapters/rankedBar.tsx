// The old CategoryBars, now the ranked bars kind: the same name and props, drawn by the one chart (B08, U4).
import { Chart } from '../chart';
import type { RankedBarChart } from '../types';

export interface CategoryRow {
  label: string;
  sen: number;
  typical: number;
}

/** Focus and context: each category this cycle, the accent where it's above its typical level, which a tick marks. */
export function CategoryBars({ rows }: { rows: CategoryRow[] }) {
  const description: RankedBarChart = {
    kind: 'rankedBar',
    title: 'Spending by category this cycle against typical',
    takeaway: '',
    unit: 'sen',
    legend: 'none',
    rows: rows.map((r, i) => ({ key: `row${i}`, label: r.label, value: r.sen, typical: r.typical })),
  };
  return <Chart description={description} table={false} />;
}
