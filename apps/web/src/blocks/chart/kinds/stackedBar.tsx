// The stacked bar kind (B08, U3): one bar for each x with its series stacked, one bar drawn across (`row`:
// the parts of one total, fixed costs · spent · left), or each bar as 100% of its parts (`share`). Only the
// top segment is rounded, at its data end; the card's colour separates the fills by 2 px; a tapped column or
// segment is outlined. Its legend is the shell's.
import { Bar, BarChart, Cell, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartContainer, type ChartConfig } from '@/components/ui/chart';
import { COLUMN, heightOf } from '../data';
import { roleColor } from '../roles';
import type { KindProps, Series } from '../types';
import { barShape, NO_CORNERS, UP, type Corners } from './bar';

export const kind = 'stackedBar' as const;

/** A row's data end is its right side. */
const ACROSS: Corners = { tl: false, tr: true, br: true, bl: false };

export function Render({ description: d, hidden, held, onPoint }: KindProps) {
  if (d.kind !== 'stackedBar') return null;
  const series = d.series.filter((s) => !hidden.has(s.key));
  // one config entry for each series: its label and its role's colour, read in the chart as var(--color-<key>)
  const config: ChartConfig = Object.fromEntries(
    d.series.map((s) => [s.key, { label: s.label, color: roleColor(s.role) }]),
  );
  const data = d.x.map((x, i) => ({
    x,
    i,
    ...Object.fromEntries(series.map((s) => [s.key, s.values[i] ?? undefined])),
  }));
  // the top segment of each bar is the last series with a value above zero
  const topOf = (i: number): string | undefined => {
    let key: string | undefined;
    for (const s of series) if ((s.values[i] ?? 0) > 0) key = s.key;
    return key;
  };
  const cornersOf = (key: string) => (i: number) => (topOf(i) === key ? (d.row ? ACROSS : UP) : NO_CORNERS);
  const heldSegment = (s: Series, i: number) =>
    held !== null && held.index === i && (d.row ? held.series === s.key : held.series === COLUMN);
  const short = (v: string) => d.xShort?.[d.x.indexOf(v)] ?? v;
  const domain: [number, number | 'dataMax'] = d.share ? [0, 1] : [0, 'dataMax'];
  const h = heightOf(d) ?? 160;
  // a row has one bar, so each segment reports its own tap (below); a column reports its place in `x`
  const onColumn = d.row
    ? undefined
    : (state: { activeLabel?: unknown } | null, e: { clientX: number; clientY: number }) => {
        const i = state?.activeLabel == null ? -1 : d.x.indexOf(String(state.activeLabel));
        if (i >= 0) onPoint({ series: COLUMN, index: i }, e);
      };
  return (
    <ChartContainer config={config} className="aspect-auto size-full" initialDimension={{ width: 320, height: h }}>
      <BarChart
        data={data}
        layout={d.row ? 'vertical' : 'horizontal'}
        stackOffset={d.share ? 'expand' : 'none'}
        margin={d.row ? { top: 0, right: 0, bottom: 0, left: 0 } : { top: 8, right: 8, bottom: 0, left: 8 }}
        barCategoryGap={8}
        accessibilityLayer
        onClick={onColumn}
      >
        {d.row ? (
          <>
            <XAxis type="number" hide domain={domain} />
            <YAxis type="category" dataKey="x" hide />
          </>
        ) : (
          <>
            <XAxis
              dataKey="x"
              tickFormatter={short}
              tickLine={false}
              axisLine={false}
              interval={0}
              tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
            />
            <YAxis hide domain={domain} />
          </>
        )}
        {/* Recharts only works out the tapped index with a Tooltip in the chart; it draws nothing, the shell's popover does */}
        <Tooltip trigger="click" content={() => null} cursor={false} />
        {series.map((s) => (
          <Bar
            key={s.key}
            dataKey={s.key}
            stackId="total"
            fill={`var(--color-${s.key})`}
            stroke="var(--card)"
            strokeWidth={2}
            isAnimationActive={false}
            shape={barShape(cornersOf(s.key))}
            onClick={d.row ? (_entry, _index, e) => onPoint({ series: s.key, index: 0 }, e) : undefined}
          >
            {/* one Cell for each row, in order: Recharts reads them by position; a held segment is outlined in the foreground, 2 px (patterns §4) */}
            {data.map((row) => (
              <Cell key={row.i} stroke={heldSegment(s, row.i) ? 'var(--foreground)' : 'var(--card)'} strokeWidth={2} />
            ))}
          </Bar>
        ))}
      </BarChart>
    </ChartContainer>
  );
}
