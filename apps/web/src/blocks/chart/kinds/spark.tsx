// The spark kind: a figure over time as a bare line, with no axis and no words (the pace on Home, a meal's
// history on Insights). The accent line stops where the figure does, a context line behind it can run the
// whole length, and the end of the line is marked. Colour by role; nothing animated; a tap reports its point.
import { Line, LineChart, ReferenceDot, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartContainer, type ChartConfig } from '@/components/ui/chart';
import { heightOf } from '../data';
import { roleColor } from '../roles';
import type { KindProps } from '../types';

export const kind = 'spark' as const;

export function Render({ description: d, hidden, held, onPoint }: KindProps) {
  if (d.kind !== 'spark') return null;
  const sparkOn = !hidden.has('spark');
  const contextOn = !!d.context && !hidden.has('context');
  // `length` puts every slot of the cycle on the axis, so the line stops at today; without it, the line's own count
  const slots = d.length ?? Math.max(d.points.length, d.context?.length ?? 0);
  const labels = Array.from({ length: slots }, (_, i) => String(i));
  const config: ChartConfig = {
    spark: { color: roleColor('accent') },
    context: { color: roleColor('context') },
  };
  const data = labels.map((x, i) => ({ x, spark: d.points[i]?.value, context: d.context?.[i] }));
  // the range starts at zero: a spend that builds up from nothing is read against nothing (the baseline is not drawn)
  const shown = [...(sparkOn ? d.points.map((p) => p.value) : []), ...(contextOn && d.context ? d.context : [])];
  const low = Math.min(0, ...shown);
  const high = Math.max(1, ...shown);
  const end = d.points.length - 1;
  const heldIndex = held?.series === 'spark' ? held.index : -1;
  return (
    <ChartContainer
      config={config}
      className="aspect-auto size-full"
      initialDimension={{ width: 320, height: heightOf(d) ?? 48 }}
    >
      <LineChart
        data={data}
        margin={{ top: 6, right: 6, bottom: 6, left: 6 }}
        accessibilityLayer
        onClick={(state, e) => {
          // the tapped slot's label is its index, as a string (see line.tsx); a slot with no point is no tap
          const i = state?.activeLabel == null ? -1 : labels.indexOf(String(state.activeLabel));
          if (i >= 0 && i < d.points.length) onPoint({ series: 'spark', index: i }, e);
        }}
      >
        <XAxis dataKey="x" hide />
        {/* Recharts only works out the tapped index with a Tooltip in the chart; it draws nothing, the shell's popover does */}
        <Tooltip trigger="click" content={() => null} cursor={false} />
        <YAxis hide domain={[low, high]} />
        {contextOn ? (
          <Line
            dataKey="context"
            type="linear"
            stroke="var(--color-context)"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            dot={false}
            activeDot={false}
            isAnimationActive={false}
          />
        ) : null}
        {sparkOn ? (
          <Line
            dataKey="spark"
            type="linear"
            stroke="var(--color-spark)"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            dot={false}
            activeDot={false}
            isAnimationActive={false}
          />
        ) : null}
        {/* markers 8 px or more, with a 2 px ring of the card (patterns §4): the end of the line, and a held point */}
        {[end, heldIndex].map((i, n) => {
          const p = d.points[i];
          return sparkOn && p ? (
            <ReferenceDot
              key={n}
              x={String(i)}
              y={p.value}
              r={4}
              fill={roleColor('accent')}
              stroke="var(--card)"
              strokeWidth={2}
            />
          ) : null;
        })}
      </LineChart>
    </ChartContainer>
  );
}
