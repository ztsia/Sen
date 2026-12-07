// The bar-and-line kind (B08, unit 4): bars for every series but one, and a line for that one. The line gets a
// second, hidden axis only when its unit differs, so each scales on its own. Bars keep a 4 px rounded data end
// on the baseline; a held column is outlined in foreground, and so is the line's point in it.
import { Bar, ComposedChart, CartesianGrid, Line, ReferenceDot, Rectangle, Tooltip, XAxis, YAxis } from 'recharts';
import type { BarShapeProps } from 'recharts';
import { ChartContainer, type ChartConfig } from '@/components/ui/chart';
import { COLUMN, heightOf } from '../data';
import { roleColor } from '../roles';
import type { KindProps, Series } from '../types';

export const kind = 'barLine' as const;

const span = (values: (number | null)[]): [number, number] => {
  const nums = values.filter((v): v is number => v !== null);
  return [Math.min(0, ...nums), Math.max(0, ...nums)];
};

export function Render({ description: d, hidden, held, onPoint }: KindProps) {
  if (d.kind !== 'barLine') return null;
  const series = d.series.filter((s) => !hidden.has(s.key));
  const line: Series | undefined = series.find((s) => s.key === d.line);
  const bars = series.filter((s) => s.key !== d.line);
  // one config entry for each series: its label and its role's colour, read in the chart as var(--color-<key>)
  const config: ChartConfig = Object.fromEntries(
    d.series.map((s) => [s.key, { label: s.label, color: roleColor(s.role) }]),
  );
  const data = d.x.map((x, i) => ({ x, ...Object.fromEntries(series.map((s) => [s.key, s.values[i] ?? undefined])) }));
  const dual = line !== undefined && d.lineUnit !== undefined && d.lineUnit !== d.unit;
  const barRange = span(bars.flatMap((s) => s.values));
  const lineRange = line ? span(line.values) : barRange;
  // with one axis the bars and the line share its range; with two, each has its own
  const leftRange = dual ? barRange : span([...bars.flatMap((s) => s.values), ...lineRange]);
  const heldAt = held?.index;
  const markers = d.x.length <= 12;
  const ticks = d.xTicks ?? [0, d.x.length - 1];
  const h = heightOf(d) ?? 160;
  return (
    <ChartContainer config={config} className="aspect-auto size-full" initialDimension={{ width: 320, height: h }}>
      <ComposedChart
        data={data}
        margin={{ top: 16, right: 8, bottom: 0, left: 8 }}
        accessibilityLayer
        onClick={(state, e) => {
          // the tapped column's label, which is its place in `x` (v3 reports the index as a string, and a
          // money-free parse isn't worth a lint exception); null when the tap hit no column
          const i = state?.activeLabel == null ? -1 : d.x.indexOf(String(state.activeLabel));
          if (i >= 0) onPoint({ series: COLUMN, index: i }, e);
        }}
      >
        <CartesianGrid vertical={false} horizontal={false} />
        <XAxis
          dataKey="x"
          ticks={ticks.map((i) => d.x[i]).filter((x): x is string => x !== undefined)}
          tickLine={false}
          axisLine={false}
          interval={0}
          tick={(t: { x?: number | string; y?: number | string; payload?: { value?: unknown } }) => {
            // a tick's own index counts the shown ticks, so the data index is found by its label
            const i = d.x.indexOf(String(t.payload?.value));
            // the end ticks anchor inward, so neither label is cut off at the card's edge
            const anchor = i === ticks[0] ? 'start' : i === ticks[ticks.length - 1] ? 'end' : 'middle';
            return (
              <text
                x={t.x}
                y={(typeof t.y === 'number' ? t.y : 0) + 12}
                textAnchor={anchor}
                fontSize={12}
                fill="var(--muted-foreground)"
              >
                {d.xShort?.[i] ?? d.x[i]}
              </text>
            );
          }}
        />
        {/* Recharts only works out the tapped index with a Tooltip in the chart; it draws nothing, the shell's popover does (D163) */}
        <Tooltip trigger="click" content={() => null} cursor={false} />
        <YAxis hide domain={leftRange} />
        {dual && line ? <YAxis yAxisId="r" orientation="right" hide domain={lineRange} /> : null}
        {bars.map((s) => (
          <Bar
            key={s.key}
            dataKey={s.key}
            fill={`var(--color-${s.key})`}
            isAnimationActive={false}
            shape={(p: BarShapeProps) => (
              // a negative bar hangs from the baseline, so its rounded end is the bottom one
              <Rectangle
                {...p}
                radius={(s.values[p.index] ?? 0) < 0 ? [0, 0, 4, 4] : [4, 4, 0, 0]}
                stroke={heldAt !== undefined && p.index === heldAt ? 'var(--foreground)' : undefined}
                strokeWidth={2}
              />
            )}
          />
        ))}
        {line ? (
          <Line
            dataKey={line.key}
            yAxisId={dual ? 'r' : undefined}
            type="linear"
            stroke={`var(--color-${line.key})`}
            strokeWidth={2}
            strokeLinecap="round"
            strokeDasharray={line.estimate ? '4 4' : undefined}
            dot={markers ? { r: 4, fill: roleColor(line.role), stroke: 'var(--card)', strokeWidth: 2 } : false}
            activeDot={false}
            isAnimationActive={false}
          />
        ) : null}
        {/* the held column's line point, ringed in foreground (patterns §4: the held point is marked) */}
        {line && heldAt !== undefined && line.values[heldAt] != null && d.x[heldAt] !== undefined ? (
          <ReferenceDot
            x={d.x[heldAt]}
            y={line.values[heldAt]!}
            yAxisId={dual ? 'r' : undefined}
            r={5}
            fill={roleColor(line.role)}
            stroke="var(--foreground)"
            strokeWidth={2}
          />
        ) : null}
      </ComposedChart>
    </ChartContainer>
  );
}
