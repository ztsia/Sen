// The line kind, and the example every other kind copies (B08, unit 1): colour only by role through
// `chartConfig`, nothing animated, the chart's own tap goes to `onPoint` and nothing else, a held point is
// marked, a hidden series is left out, an estimate is dashed. The popover, legend and table are the shell's.
import { CartesianGrid, Line, LineChart, ReferenceDot, ReferenceLine, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartContainer, type ChartConfig } from '@/components/ui/chart';
import { formatValue, COLUMN, heightOf } from '../data';
import { roleColor } from '../roles';
import type { KindProps } from '../types';

export const kind = 'line' as const;

export function Render({ description: d, hidden, held, onPoint }: KindProps) {
  if (d.kind !== 'line') return null;
  const series = d.series.filter((s) => !hidden.has(s.key));
  // one config entry for each series: its label and its role's colour, read in the chart as var(--color-<key>)
  const config: ChartConfig = Object.fromEntries(
    d.series.map((s) => [s.key, { label: s.label, color: roleColor(s.role) }]),
  );
  const data = d.x.map((x, i) => ({ x, ...Object.fromEntries(series.map((s) => [s.key, s.values[i] ?? undefined])) }));
  const all = series.flatMap((s) => s.values.filter((v): v is number => v !== null));
  const top = Math.max(0, d.reference?.value ?? 0, ...all);
  const bottom = Math.min(0, ...all);
  const ticks = d.xTicks ?? [0, d.x.length - 1];
  const h = heightOf(d) ?? 144;
  return (
    <ChartContainer config={config} className="aspect-auto size-full" initialDimension={{ width: 320, height: h }}>
      <LineChart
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
        <YAxis hide domain={[bottom, top]} />
        {d.reference ? (
          <ReferenceLine
            y={d.reference.value}
            stroke="var(--border)"
            strokeDasharray={d.reference.dashed ? '4 4' : undefined}
            label={{
              value: `${d.reference.label} ${formatValue(d.unit, d.reference.value)}`,
              position: 'insideTopLeft',
              fill: 'var(--muted-foreground)',
              fontSize: 12,
            }}
          />
        ) : null}
        {held ? <ReferenceLine x={d.x[held.index]} stroke="var(--border)" /> : null}
        {series.map((s) => (
          <Line
            key={s.key}
            dataKey={s.key}
            type={d.stepped ? 'stepAfter' : 'linear'}
            stroke={`var(--color-${s.key})`}
            strokeWidth={2}
            strokeLinecap="round"
            strokeDasharray={s.estimate ? '4 4' : undefined}
            dot={false}
            activeDot={false}
            isAnimationActive={false}
          />
        ))}
        {/* markers 8 px or more, with a 2 px ring of the card (patterns §4): the mark, and the held point */}
        {[d.mark, held?.index].map((i, n) => {
          const s = series[0];
          const v = i === undefined || !s ? null : s.values[i];
          return i === undefined || !s || v == null ? null : (
            <ReferenceDot
              key={n}
              x={d.x[i]}
              y={v}
              r={5}
              fill={roleColor(s.role)}
              stroke="var(--card)"
              strokeWidth={2}
            />
          );
        })}
      </LineChart>
    </ChartContainer>
  );
}
