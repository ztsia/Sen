// The treemap kind: one cell for each node, sized by its amount and coloured by role; each cell is a tap target
// with its own onClick and a keyboard path, and a held cell is outlined (B08, unit 7).
import { Treemap } from 'recharts';
import { ChartContainer, type ChartConfig } from '@/components/ui/chart';
import { formatValue, heightOf } from '../data';
import { roleColor, seriesRole, SERIES_SLOTS } from '../roles';
import type { KindProps } from '../types';

export const kind = 'treemap' as const;

// Recharts gives a cell its box and nothing else. The words sit on a chip of the card's colour, so they read on any
// role's fill, and a label is estimated at 12 px type: one that doesn't fit is cut with an ellipsis or left out,
// never drawn past the cell's edge. The table behind the chart has the exact figures.
const CHAR_PX = 8;
const INSET = 4;
const PAD = 4;
const LINE = 15;

function fits(text: string, maxPx: number): boolean {
  return text.length * CHAR_PX <= maxPx;
}

function cut(text: string, maxPx: number): string | null {
  if (fits(text, maxPx)) return text;
  const n = Math.floor(maxPx / CHAR_PX) - 1;
  return n < 1 ? null : `${text.slice(0, n)}…`;
}

interface CellProps {
  x: number;
  y: number;
  width: number;
  height: number;
  nodeKey: string;
  label: string;
  amount: string;
  held: boolean;
  onTap: (at: { clientX: number; clientY: number }) => void;
}

function Cell({ x, y, width, height, nodeKey, label, amount, held, onTap }: CellProps) {
  // under about 56 × 32 px a cell keeps its colour and drops its words
  const small = width < 56 || height < 32;
  const room = width - 2 * (INSET + PAD);
  const name = small ? null : cut(label, room);
  const value = small || height < 46 || !fits(amount, room) ? null : amount;
  const lines = (name ? 1 : 0) + (value ? 1 : 0);
  const widest = Math.max(name?.length ?? 0, value?.length ?? 0) * CHAR_PX;
  const chipX = x + INSET;
  const chipY = y + INSET;
  return (
    <g
      role="button"
      data-dense-target=""
      tabIndex={0}
      aria-label={`${label}, ${amount}`}
      onClick={(e) => onTap({ clientX: e.clientX, clientY: e.clientY })}
      onKeyDown={(e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        const r = e.currentTarget.getBoundingClientRect();
        onTap({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 });
      }}
    >
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={4}
        fill={`var(--color-${nodeKey})`}
        stroke={held ? 'var(--foreground)' : 'var(--card)'}
        strokeWidth={2}
      />
      {lines ? (
        <rect
          x={chipX}
          y={chipY}
          width={widest + 2 * PAD}
          height={lines * LINE + 2 * PAD - 4}
          rx={3}
          fill="var(--card)"
        />
      ) : null}
      {name ? (
        <text x={chipX + PAD} y={chipY + PAD + 9} fontSize={12} fill="var(--foreground)">
          {name}
        </text>
      ) : null}
      {value ? (
        <text
          x={chipX + PAD}
          y={chipY + PAD + 9 + (name ? LINE : 0)}
          fontSize={12}
          fill="var(--foreground)"
          className="num"
        >
          {value}
        </text>
      ) : null}
    </g>
  );
}

export function Render({ description: d, held, onPoint }: KindProps) {
  if (d.kind !== 'treemap') return null;
  // each node's role, or the separate-series slots cycled in order; a node's key is its name, so Recharts keeps it
  const rows = d.nodes.map((n, i) => ({
    key: n.key,
    label: n.label,
    amount: formatValue(d.unit, n.value),
    role: n.role ?? seriesRole(i % SERIES_SLOTS),
  }));
  const byKey = new Map(rows.map((r) => [r.key, r]));
  // one config entry per node: its colour, read in the cell as var(--color-<key>)
  const config: ChartConfig = Object.fromEntries(
    rows.map((r) => [r.key, { label: r.label, color: roleColor(r.role) }]),
  );
  const data = d.nodes.map((n) => ({ name: n.key, size: n.value }));
  const h = heightOf(d) ?? 176;
  return (
    <ChartContainer config={config} className="aspect-auto size-full" initialDimension={{ width: 320, height: h }}>
      <Treemap
        data={data}
        dataKey="size"
        nameKey="name"
        isAnimationActive={false}
        content={(p) => {
          const r = byKey.get(p.name);
          if (!r) return <g />;
          return (
            <Cell
              x={p.x}
              y={p.y}
              width={p.width}
              height={p.height}
              nodeKey={r.key}
              label={r.label}
              amount={r.amount}
              held={held?.series === r.key}
              onTap={(at) => onPoint({ series: r.key, index: 0 }, at)}
            />
          );
        }}
      />
    </ChartContainer>
  );
}
