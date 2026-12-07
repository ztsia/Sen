// The ring kind: a share of a target as concentric rings on a muted track, the first outermost (B08, U5).
// Each ring is a radial bar in its role with round caps; one ring, or a total, reads its percent in the
// middle. A tap holds a ring and the held ring is outlined in the foreground. Nothing animates.
import { Cell, PolarAngleAxis, RadialBar, RadialBarChart } from 'recharts';
import { ChartContainer, type ChartConfig } from '@/components/ui/chart';
import { percent } from '@sen/core/money';
import { heightOf } from '../data';
import { roleColor, seriesRole } from '../roles';
import type { KindProps, RingChart } from '../types';

export const kind = 'ring' as const;

type Ring = RingChart['rings'][number];

/** A part of a whole as a whole percent, capped at a full ring: the share `percent` reads, never an amount. */
const shareOf = (part: number, whole: number): number => (whole > 0 ? Math.min(100, percent(part / whole)) : 0);

/**
 * A ring's fill as a whole percent: its value against its target. With no target, a chart of one ring draws only
 * its track (0, never a full ring that reads as done); a chart of several takes its share of every ring's value.
 */
function fillOf(d: RingChart, r: Ring): number {
  if (r.target > 0) return shareOf(r.value, r.target);
  if (d.rings.length === 1) return 0;
  return shareOf(
    r.value,
    d.rings.reduce((n, x) => n + x.value, 0),
  );
}

/** The percent in the middle: the one ring's, or the total's when the chart has a total; none when there's no target. */
function centreOf(d: RingChart): string | null {
  if (d.total) {
    const value = d.rings.reduce((n, r) => n + r.value, 0);
    const target = d.rings.reduce((n, r) => n + r.target, 0);
    return target > 0 ? `${shareOf(value, target)}%` : null;
  }
  const only = d.rings.length === 1 ? d.rings[0] : undefined;
  return only && only.target > 0 ? `${fillOf(d, only)}%` : null;
}

export function Render({ description: d, held, onPoint }: KindProps) {
  if (d.kind !== 'ring') return null;
  // the box is square at the description's size; one ring's stroke is a tenth of it, several rings share 10 px
  const size = heightOf(d) ?? 96;
  const thick = d.rings.length > 1 ? 10 : Math.max(4, Math.round(size / 10));
  const outer = size / 2 - 2; // room for the held outline inside the box
  const config: ChartConfig = Object.fromEntries(
    d.rings.map((r, i) => [
      r.key,
      { label: r.label, color: roleColor(r.role ?? (d.rings.length > 1 ? seriesRole(i) : 'accent')) },
    ]),
  );
  // Recharts draws the first datum innermost, so the rings are handed over reversed: the first ring is outermost
  const rings = [...d.rings].reverse();
  const data = rings.map((r) => ({ name: r.key, value: fillOf(d, r) }));
  const centre = centreOf(d);
  return (
    <div className="relative mx-auto" style={{ width: size, height: size }}>
      <ChartContainer
        config={config}
        className="aspect-auto size-full"
        initialDimension={{ width: size, height: size }}
      >
        <RadialBarChart
          data={data}
          innerRadius={Math.max(0, outer - d.rings.length * (thick + 4) + 4)}
          outerRadius={outer}
          startAngle={90}
          endAngle={-270}
          barSize={thick}
          barGap={4}
          accessibilityLayer
        >
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} axisLine={false} />
          <RadialBar
            dataKey="value"
            cornerRadius={thick / 2}
            background={{ fill: 'var(--muted)' }}
            isAnimationActive={false}
            onClick={(_, i, e) => {
              const r = rings[i];
              if (r) onPoint({ series: r.key, index: 0 }, e);
            }}
          >
            {rings.map((r) => (
              <Cell
                key={r.key}
                fill={`var(--color-${r.key})`}
                stroke={held?.series === r.key ? 'var(--foreground)' : 'none'}
                strokeWidth={2}
              />
            ))}
          </RadialBar>
        </RadialBarChart>
      </ChartContainer>
      {centre ? (
        <span className="num pointer-events-none absolute inset-0 flex items-center justify-center text-base font-semibold text-foreground">
          {centre}
        </span>
      ) : null}
    </div>
  );
}
