// The waterfall kind: a total is a bar from zero, a change floats on the running total, and a bar that crosses zero
// is one bar. Each bar is a tap target for its step; a held step is outlined (B08, unit 7).
import { Bar, BarChart, XAxis, YAxis, type BarShapeProps } from 'recharts';
import { ChartContainer, type ChartConfig } from '@/components/ui/chart';
import { formatValue, heightOf } from '../data';
import { roleColor, type Role } from '../roles';
import type { KindProps } from '../types';

export const kind = 'waterfall' as const;

// One row per step. Recharts draws a bar between the two numbers of its `span`, so a bar that crosses zero is one
// bar and needs no stacking; `end` is where the step lands, the corner that is rounded.
interface Row {
  x: string;
  stepKey: string;
  index: number;
  amount: string;
  end: number;
  lo: number;
  hi: number;
  span: [number, number];
  /** 0 for a value label on the first line above its bar, 1 for the line above that */
  lane: number;
}

// Past five steps a phone has a bit over 40 px a step, so a long label is cut to six characters in all, the ellipsis
// included; the table has the full words.
const SHORT_AT = 5;
const SHORT_LEN = 6;
function shortLabel(label: string, steps: number): string {
  if (steps <= SHORT_AT || label.length <= SHORT_LEN) return label;
  return `${label.slice(0, SHORT_LEN - 1).trimEnd()}…`;
}

// From four steps up, neighbouring value labels are closer than their own words at phone width. Then the values sit
// on two rows above the plot, alternately, so no two neighbours share a row; each still stands over its own bar.
const LANES_FROM = 4;
const LANE_PX = 14;
const TOP = 16;
const SIDE = 16;

/** A rectangle with the top or the bottom corners rounded by up to 4 px; the flat end sits on the baseline or the step. */
function barPath(x: number, y: number, w: number, h: number, top: boolean, bottom: boolean): string {
  const r = Math.min(4, w / 2, h / 2);
  const t = top ? r : 0;
  const b = bottom ? r : 0;
  return [
    `M${x + t},${y}`,
    `H${x + w - t}`,
    t ? `A${t},${t} 0 0 1 ${x + w},${y + t}` : '',
    `V${y + h - b}`,
    b ? `A${b},${b} 0 0 1 ${x + w - b},${y + h}` : '',
    `H${x + b}`,
    b ? `A${b},${b} 0 0 1 ${x},${y + h - b}` : '',
    `V${y + t}`,
    t ? `A${t},${t} 0 0 1 ${x + t},${y}` : '',
    'Z',
  ].join(' ');
}

export function Render({ description: d, held, onPoint }: KindProps) {
  if (d.kind !== 'waterfall') return null;
  const steps = d.steps.map((s) => ({
    ...s,
    role: (s.type === 'total' ? 'context' : s.value >= 0 ? 'accent' : 's2') as Role,
  }));
  const lanes = steps.length >= LANES_FROM;
  const plotTop = lanes ? TOP + LANE_PX : TOP;
  // the running total: a total starts at zero, a change starts where the last step landed
  let running = 0;
  const rows: Row[] = steps.map((s, i) => {
    const start = s.type === 'total' ? 0 : running;
    const end = s.type === 'total' ? s.value : running + s.value;
    running = end;
    const lo = Math.min(start, end);
    const hi = Math.max(start, end);
    return {
      x: shortLabel(s.label, steps.length),
      stepKey: s.key,
      index: i,
      amount: formatValue(d.unit, s.value),
      end,
      lo,
      hi,
      span: [lo, hi],
      lane: lanes && i % 2 === 1 ? 1 : 0,
    };
  });
  // one config entry per step: its colour, read in the bar as var(--color-<key>)
  const config: ChartConfig = Object.fromEntries(
    steps.map((s) => [s.key, { label: s.label, color: roleColor(s.role) }]),
  );
  const top = Math.max(0, ...rows.map((r) => r.hi));
  const bottom = Math.min(0, ...rows.map((r) => r.lo));
  const h = heightOf(d) ?? 176;

  // a step's bar: its rounded corner is the one where the step lands, and its value sits above the bar
  const piece = (p: BarShapeProps) => {
    const row: Row = p.payload;
    const moves = row.hi !== row.lo;
    const isHeld = held?.series === row.stepKey;
    const cx = p.x + p.width / 2;
    return (
      <g>
        {moves && p.width > 0 && p.height > 0 ? (
          <path
            d={barPath(p.x, p.y, p.width, p.height, row.end === row.hi, row.end === row.lo)}
            fill={`var(--color-${row.stepKey})`}
            stroke={isHeld ? 'var(--foreground)' : 'var(--card)'}
            strokeWidth={2}
            role="button"
            data-dense-target=""
            tabIndex={0}
            aria-label={`${row.x}, ${row.amount}`}
            onClick={(e) => onPoint({ series: row.stepKey, index: row.index }, e)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' && e.key !== ' ') return;
              e.preventDefault();
              const r = e.currentTarget.getBoundingClientRect();
              onPoint(
                { series: row.stepKey, index: row.index },
                { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 },
              );
            }}
          />
        ) : null}
        <text
          x={cx}
          y={lanes ? plotTop - 6 - row.lane * LANE_PX : p.y - 6}
          textAnchor="middle"
          fontSize={12}
          fill="var(--muted-foreground)"
        >
          {row.amount}
        </text>
      </g>
    );
  };

  return (
    <ChartContainer config={config} className="aspect-auto size-full" initialDimension={{ width: 320, height: h }}>
      <BarChart
        data={rows}
        margin={{ top: plotTop, right: SIDE, bottom: 0, left: SIDE }}
        barCategoryGap="24%"
        accessibilityLayer
      >
        <XAxis
          dataKey="x"
          interval={0}
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }}
        />
        <YAxis hide domain={[bottom, top]} />
        <Bar dataKey="span" shape={piece} isAnimationActive={false} />
      </BarChart>
    </ChartContainer>
  );
}
