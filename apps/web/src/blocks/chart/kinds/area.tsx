// The area kind (B08, unit 2): series overlaid, stacked, or shared out to 100%. Taps and held points follow
// line.tsx. A stacked band is set apart by a 2 px card gap; an estimate's edge is dashed (patterns §4).
import { Area, AreaChart, CartesianGrid, ReferenceDot, ReferenceLine, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartContainer, type ChartConfig } from '@/components/ui/chart';
import { COLUMN, heightOf } from '../data';
import { roleColor } from '../roles';
import type { KindProps, Series } from '../types';

export const kind = 'area' as const;

export function Render({ description: d, hidden, held, onPoint }: KindProps) {
  if (d.kind !== 'area') return null;
  const series = d.series.filter((s) => !hidden.has(s.key));
  // one config entry for each series: its label and its role's colour, read in the chart as var(--color-<key>)
  const config: ChartConfig = Object.fromEntries(
    d.series.map((s) => [s.key, { label: s.label, color: roleColor(s.role) }]),
  );
  const data = d.x.map((x, i) => ({ x, ...Object.fromEntries(series.map((s) => [s.key, s.values[i] ?? undefined])) }));
  const valueAt = (s: Series, i: number) => s.values[i] ?? 0;
  const totalAt = (i: number) => series.reduce((n, s) => n + valueAt(s, i), 0);
  // where a series' edge sits at one x: its own value, the running total up to it when stacked, or that
  // total's share of the column when shared out (a ratio, for geometry only; the popover reads the share)
  const edgeAt = (s: Series, i: number): number | null => {
    if (s.values[i] == null) return null;
    if (d.stack === 'none') return valueAt(s, i);
    const upTo = series.slice(0, series.indexOf(s) + 1).reduce((n, t) => n + valueAt(t, i), 0);
    if (d.stack === 'stacked') return upTo;
    const total = totalAt(i);
    return total > 0 ? upTo / total : 0;
  };
  const all = series.flatMap((s) => s.values.filter((v): v is number => v !== null));
  const top = d.stack === 'stacked' ? Math.max(0, ...d.x.map((_, i) => totalAt(i))) : Math.max(0, ...all);
  const bottom = d.stack === 'none' ? Math.min(0, ...all) : 0;
  const domain = d.stack === 'share' ? [0, 1] : [bottom, top];
  const stacked = d.stack !== 'none';
  const ticks = d.xTicks ?? [0, d.x.length - 1];
  const heldAt = held?.index;
  const h = heightOf(d) ?? 144;
  return (
    <ChartContainer config={config} className="aspect-auto size-full" initialDimension={{ width: 320, height: h }}>
      <AreaChart
        data={data}
        margin={{ top: 16, right: 8, bottom: 0, left: 8 }}
        accessibilityLayer
        stackOffset={d.stack === 'share' ? 'expand' : undefined}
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
        <YAxis hide domain={domain} />
        {series.map((s) => {
          const color = `var(--color-${s.key})`;
          return (
            <Area
              key={s.key}
              dataKey={s.key}
              type="linear"
              // a stacked band's edge is the card's colour, so each fill is set apart from the one above
              stackId={stacked ? 'stack' : undefined}
              fill={color}
              fillOpacity={stacked ? 0.9 : 0.15}
              stroke={stacked ? 'var(--card)' : color}
              strokeWidth={2}
              strokeLinecap="round"
              strokeDasharray={s.estimate ? '4 4' : undefined}
              dot={false}
              activeDot={false}
              isAnimationActive={false}
            />
          );
        })}
        {heldAt !== undefined ? <ReferenceLine x={d.x[heldAt]} stroke="var(--foreground)" strokeWidth={1} /> : null}
        {/* markers 8 px or more, with a 2 px ring of the card (patterns §4): one on each visible series at the held column */}
        {heldAt !== undefined
          ? series.map((s) => {
              const x = d.x[heldAt];
              const y = edgeAt(s, heldAt);
              return x === undefined || y == null ? null : (
                <ReferenceDot
                  key={s.key}
                  x={x}
                  y={y}
                  r={4}
                  fill={roleColor(s.role)}
                  stroke="var(--card)"
                  strokeWidth={2}
                />
              );
            })
          : null}
      </AreaChart>
    </ChartContainer>
  );
}
