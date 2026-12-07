// The donut kind (B08, unit 4): the parts of a whole as arcs, the total in the middle, one part pulled out.
// The legend is the shell's. A tap on an arc reports its part and draws nothing else; a held arc is outlined.
import { Pie, PieChart, Sector, type PieSectorShapeProps } from 'recharts';
import { ChartContainer, type ChartConfig } from '@/components/ui/chart';
import { formatValue, heightOf } from '../data';
import { roleColor, seriesRole } from '../roles';
import type { KindProps } from '../types';

export const kind = 'donut' as const;

export function Render({ description: d, hidden, held, onPoint }: KindProps) {
  if (d.kind !== 'donut') return null;
  // a part's colour is its role, or its place among all the parts (as the legend reads it, data.ts); hidden parts are left out
  const config: ChartConfig = Object.fromEntries(
    d.parts.map((p, i) => [p.key, { label: p.label, color: roleColor(p.role ?? seriesRole(i)) }]),
  );
  const parts = d.parts.filter((p) => !hidden.has(p.key));
  const slices = parts.map((p) => ({ name: p.label, value: p.value }));
  const h = heightOf(d) ?? 176;
  return (
    <div className="relative size-full">
      <ChartContainer config={config} className="aspect-auto size-full" initialDimension={{ width: 320, height: h }}>
        <PieChart accessibilityLayer>
          {/* the hole is wide enough for the total printed in it, at 16 px, without touching the ring */}
          <Pie
            data={slices}
            dataKey="value"
            nameKey="name"
            innerRadius="68%"
            outerRadius="90%"
            rootTabIndex={0}
            isAnimationActive={false}
            onClick={(_, i, e) => {
              const part = parts[i];
              if (part) onPoint({ series: part.key, index: 0 }, e);
            }}
            shape={(props: PieSectorShapeProps) => {
              const part = parts[props.index];
              const pulled = part !== undefined && d.highlight === part.key;
              const outlined = part !== undefined && held?.series === part.key;
              // the gap between arcs is the card's colour, 2 px; the held arc is outlined in foreground instead
              return (
                <Sector
                  {...props}
                  outerRadius={props.outerRadius + (pulled ? 4 : 0)}
                  fill={part ? `var(--color-${part.key})` : undefined}
                  stroke={outlined ? 'var(--foreground)' : 'var(--card)'}
                  strokeWidth={2}
                />
              );
            }}
          />
        </PieChart>
      </ChartContainer>
      {d.center ? (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xs text-muted-foreground">{d.center.label}</span>
          <span className="num text-base font-semibold text-foreground">{formatValue(d.unit, d.center.value)}</span>
        </div>
      ) : null}
    </div>
  );
}
