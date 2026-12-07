// The bar kind (B08, U3): one bar for each x, or with more than one series the series side by side. With one
// series the highlighted x is in the accent and the rest in the context grey, a negative value takes its own
// role, and a tap holds the whole column. Bars are rounded at their data end only, so they stand on the
// baseline; nothing animates.
import { Bar, BarChart, Cell, LabelList, ReferenceLine, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartContainer, type ChartConfig } from '@/components/ui/chart';
import { COLUMN, formatValue, heightOf } from '../data';
import { roleColor, type Role } from '../roles';
import type { KindProps, Series } from '../types';

export const kind = 'bar' as const;

/** The corners of a bar that are rounded; the rest are square, on the baseline. */
export interface Corners {
  tl: boolean;
  tr: boolean;
  br: boolean;
  bl: boolean;
}
export const NO_CORNERS: Corners = { tl: false, tr: false, br: false, bl: false };
/** A positive value: its top is the data end. A negative one: its bottom is. */
export const UP: Corners = { tl: true, tr: true, br: false, bl: false };
export const DOWN: Corners = { tl: false, tr: false, br: true, bl: true };
const RADIUS = 4;

export const endCorners = (v: number | null | undefined): Corners =>
  v == null || v === 0 ? NO_CORNERS : v > 0 ? UP : DOWN;

/**
 * A rectangle with the chosen corners rounded (patterns §4: 4 px at the data end, square on the baseline).
 * Recharts gives a negative bar a negative height (it hangs below the baseline), so the box is put the right way up first.
 */
export function barPath(x: number, y: number, w: number, h: number, c: Corners): string {
  const l = w < 0 ? x + w : x;
  const t = h < 0 ? y + h : y;
  const width = Math.abs(w);
  const height = Math.abs(h);
  if (width <= 0 || height <= 0) return '';
  const r = Math.min(RADIUS, width / 2, height / 2);
  const rt = l + width;
  const b = t + height;
  return [
    `M${l + (c.tl ? r : 0)} ${t}`,
    `H${rt - (c.tr ? r : 0)}`,
    c.tr ? `A${r} ${r} 0 0 1 ${rt} ${t + r}` : '',
    `V${b - (c.br ? r : 0)}`,
    c.br ? `A${r} ${r} 0 0 1 ${rt - r} ${b}` : '',
    `H${l + (c.bl ? r : 0)}`,
    c.bl ? `A${r} ${r} 0 0 1 ${l} ${b - r}` : '',
    `V${t + (c.tl ? r : 0)}`,
    c.tl ? `A${r} ${r} 0 0 1 ${l + r} ${t}` : '',
    'Z',
  ].join(' ');
}

export interface BarShapeProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number | string;
  payload?: { i?: number };
}

/** A bar's shape, its rounded corners chosen by the bar's index in `x` (each row of the data carries `i`). */
export function barShape(corners: (i: number) => Corners) {
  return ({ x = 0, y = 0, width = 0, height = 0, fill, stroke, strokeWidth, payload }: BarShapeProps) => (
    <path
      d={barPath(x, y, width, height, corners(payload?.i ?? -1))}
      fill={fill}
      stroke={stroke}
      strokeWidth={strokeWidth}
    />
  );
}

export function Render({ description: d, hidden, held, onPoint }: KindProps) {
  if (d.kind !== 'bar') return null;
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
  const single = d.series.length === 1;
  const negative: Role = d.negativeRole ?? 'context';
  // one series: the highlighted bar in the accent, the rest in the grey, a negative value in its own role.
  // Several series: each in its own colour, side by side.
  const colourOf = (s: Series, i: number): string => {
    if (!single) return `var(--color-${s.key})`;
    const v = s.values[i];
    const role: Role = v == null ? 'context' : v < 0 ? negative : i === d.highlight ? 'accent' : 'context';
    return roleColor(role);
  };
  const all = series.flatMap((s) => s.values.filter((v): v is number => v != null));
  const top = Math.max(0, d.reference?.value ?? 0, ...all);
  const bottom = Math.min(0, ...all);
  const span = top - bottom || 1;
  // a negative bar's value label sits below it, so the axis leaves room under the lowest bar
  const pad = bottom < 0 ? span * 0.2 : 0;
  const ticks = d.xTicks?.map((i) => d.x[i]).filter((x): x is string => x !== undefined);
  const short = (v: string) => d.xShort?.[d.x.indexOf(v)] ?? v;
  const h = heightOf(d) ?? 160;
  return (
    <ChartContainer config={config} className="aspect-auto size-full" initialDimension={{ width: 320, height: h }}>
      <BarChart
        data={data}
        margin={{ top: 20, right: 8, bottom: 0, left: 8 }}
        barCategoryGap={8}
        accessibilityLayer
        onClick={(state, e) => {
          // the tapped column's label, which is its place in `x`; null when the tap hit no column
          const i = state?.activeLabel == null ? -1 : d.x.indexOf(String(state.activeLabel));
          if (i >= 0) onPoint({ series: COLUMN, index: i }, e);
        }}
      >
        <XAxis
          dataKey="x"
          ticks={ticks}
          tickFormatter={short}
          tickLine={false}
          axisLine={false}
          interval={0}
          tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
        />
        {/* Recharts only works out the tapped index with a Tooltip in the chart; it draws nothing, the shell's popover does */}
        <Tooltip trigger="click" content={() => null} cursor={false} />
        <YAxis hide domain={[bottom - pad, top]} />
        {d.reference ? (
          <ReferenceLine
            y={d.reference.value}
            stroke="var(--muted-foreground)"
            strokeDasharray="4 4"
            // written in full by the caller, and set in the top margin at the left, clear of the value labels
            // that sit on the line (a label beside the line runs into them)
            label={() => (
              <text x={8} y={12} fontSize={12} fill="var(--muted-foreground)">
                {d.reference?.label}
              </text>
            )}
          />
        ) : null}
        {series.map((s) => (
          <Bar
            key={s.key}
            dataKey={s.key}
            fill={`var(--color-${s.key})`}
            isAnimationActive={false}
            shape={barShape((i) => endCorners(s.values[i]))}
          >
            {data.map((row) => {
              // a held column's bar gets a 2 px foreground outline (patterns §4)
              const isHeld = held?.index === row.i;
              return (
                <Cell
                  key={row.i}
                  fill={colourOf(s, row.i)}
                  stroke={isHeld ? 'var(--foreground)' : 'none'}
                  strokeWidth={isHeld ? 2 : 0}
                />
              );
            })}
            {d.valueLabels ? (
              <>
                {/* a value label has a halo of the card, so it reads where the reference line runs through it */}
                <LabelList
                  dataKey={s.key}
                  position="top"
                  fill="var(--muted-foreground)"
                  stroke="var(--card)"
                  strokeWidth={3}
                  paintOrder="stroke"
                  fontSize={12}
                  formatter={(v: unknown) => (typeof v === 'number' && v >= 0 ? formatValue(d.unit, v) : '')}
                />
                <LabelList
                  dataKey={s.key}
                  position="bottom"
                  fill="var(--muted-foreground)"
                  stroke="var(--card)"
                  strokeWidth={3}
                  paintOrder="stroke"
                  fontSize={12}
                  formatter={(v: unknown) => (typeof v === 'number' && v < 0 ? formatValue(d.unit, v) : '')}
                />
              </>
            ) : null}
          </Bar>
        ))}
      </BarChart>
    </ChartContainer>
  );
}
