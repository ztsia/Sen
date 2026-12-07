// The flow kind: a Sankey diagram whose links are the amounts moving from one node to the next. A node is a tap
// target and a link taps its destination; each node is a keyboard target, and a held node is outlined (B08, unit 7).
import { Sankey, type SankeyLinkProps, type SankeyNodeProps } from 'recharts';
import { ChartContainer, type ChartConfig } from '@/components/ui/chart';
import { formatValue, heightOf } from '../data';
import { roleColor, seriesRole, SERIES_SLOTS, type Role } from '../roles';
import type { FlowChart, KindProps } from '../types';

export const kind = 'flow' as const;

// The labels sit in a gutter on each side: a source's on its left, everything else's on its right, so none is
// drawn over the box's edge. A label longer than the gutter is cut; the table has the full words.
const MARGIN = { top: 8, right: 72, bottom: 8, left: 72 };
const LABEL_LEN = 11;
function shortLabel(label: string): string {
  return label.length > LABEL_LEN ? `${label.slice(0, LABEL_LEN - 1)}…` : label;
}

/** The sum of the links `pick` selects. */
function total(links: FlowChart['links'], pick: (l: FlowChart['links'][number]) => boolean): number {
  return links.reduce((n, l) => (pick(l) ? n + l.value : n), 0);
}

export function Render({ description: d, held, onPoint }: KindProps) {
  if (d.kind !== 'flow') return null;
  const nodes = d.nodes;
  const pairs = d.links;
  const fromSet = new Set(pairs.map((l) => l.from));
  const toSet = new Set(pairs.map((l) => l.to));
  const labels = new Map(nodes.map((n) => [n.key, n.label]));
  // a node's amount is the larger of what comes in and what goes out, as the diagram draws it
  const amounts = new Map(
    nodes.map((n) => [
      n.key,
      Math.max(
        total(pairs, (l) => l.to === n.key),
        total(pairs, (l) => l.from === n.key),
      ),
    ]),
  );
  // a source takes context, a node in the middle accent, and each destination the separate-series slots in turn
  let destinations = 0;
  const roles = new Map<string, Role>(
    nodes.map((n) => {
      if (!toSet.has(n.key)) return [n.key, 'context'];
      if (fromSet.has(n.key)) return [n.key, 'accent'];
      return [n.key, seriesRole(destinations++ % SERIES_SLOTS)];
    }),
  );
  // one config entry per node: its colour, read in the diagram as var(--color-<key>)
  const config: ChartConfig = Object.fromEntries(
    nodes.map((n) => [n.key, { label: n.label, color: roleColor(roles.get(n.key) ?? 'context') }]),
  );
  const index = new Map(nodes.map((n, i) => [n.key, i]));
  const links = pairs.flatMap((l) => {
    const source = index.get(l.from);
    const target = index.get(l.to);
    return source === undefined || target === undefined ? [] : [{ source, target, value: l.value }];
  });
  const data = { nodes: nodes.map((n) => ({ name: n.key })), links };
  const h = heightOf(d) ?? 208;
  const unit = d.unit;

  return (
    <ChartContainer config={config} className="aspect-auto size-full" initialDimension={{ width: 320, height: h }}>
      <Sankey
        data={data}
        nodePadding={12}
        margin={MARGIN}
        link={(p: SankeyLinkProps) => {
          const from = p.payload.source.name;
          const to = p.payload.target.name;
          const path = [
            `M${p.sourceX},${p.sourceY}`,
            `C${p.sourceControlX},${p.sourceY} ${p.targetControlX},${p.targetY} ${p.targetX},${p.targetY}`,
            `L${p.targetX},${p.targetY + p.linkWidth}`,
            `C${p.targetControlX},${p.targetY + p.linkWidth} ${p.sourceControlX},${p.sourceY + p.linkWidth} ${p.sourceX},${p.sourceY + p.linkWidth}`,
            'Z',
          ].join(' ');
          return (
            <path
              d={path}
              fill={`var(--color-${from})`}
              fillOpacity={0.25}
              stroke="none"
              onClick={(e) => onPoint({ series: to, index: 0 }, e)}
            />
          );
        }}
        node={(p: SankeyNodeProps) => {
          const key = p.payload.name;
          const label = labels.get(key) ?? key;
          const amount = formatValue(unit, amounts.get(key) ?? 0);
          const source = !toSet.has(key);
          const isHeld = held?.series === key;
          const cy = p.y + p.height / 2;
          return (
            <g>
              <rect
                x={p.x}
                y={p.y}
                width={p.width}
                height={p.height}
                rx={2}
                fill={`var(--color-${key})`}
                stroke={isHeld ? 'var(--foreground)' : 'none'}
                strokeWidth={2}
                role="button"
                data-dense-target=""
                tabIndex={0}
                aria-label={`${label}, ${amount}`}
                onClick={(e) => onPoint({ series: key, index: 0 }, e)}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter' && e.key !== ' ') return;
                  e.preventDefault();
                  const r = e.currentTarget.getBoundingClientRect();
                  onPoint({ series: key, index: 0 }, { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 });
                }}
              />
              <text
                x={source ? p.x - 6 : p.x + p.width + 6}
                y={cy}
                dy="0.35em"
                textAnchor={source ? 'end' : 'start'}
                fontSize={12}
                fill="var(--foreground)"
                stroke="var(--card)"
                strokeWidth={3}
                paintOrder="stroke"
              >
                {shortLabel(label)}
              </text>
            </g>
          );
        }}
      />
    </ChartContainer>
  );
}
