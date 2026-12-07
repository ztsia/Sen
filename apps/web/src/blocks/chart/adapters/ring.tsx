// GoalRing, drawn by the one chart as a ring (B08, U5): the same props as the component it replaces, so the
// goal screens don't change. The screen brings its own row, so the table is off.
import { formatSen, percent } from '@sen/core/money';
import { Chart } from '../chart';
import type { RingChart } from '../types';

/** A goal's progress: saved against its target, in the accent. Not a risk meter, so it never takes the warning. */
export function GoalRing({ saved, target, size = 'md' }: { saved: number; target: number; size?: 'md' | 'lg' }) {
  const share = target > 0 ? Math.min(1, saved / target) : 0;
  const description: RingChart = {
    kind: 'ring',
    title: 'Saved towards the goal',
    // with no target there's no share to read, so the takeaway says so and the ring draws only its track
    takeaway:
      target > 0
        ? `${formatSen(saved)} of ${formatSen(target)} saved, ${percent(share)}%.`
        : `${formatSen(saved)} saved, no target set.`,
    unit: 'sen',
    legend: 'none',
    rings: [{ key: 'saved', label: 'Saved', value: saved, target }],
    size: size === 'lg' ? 96 : 48,
  };
  return (
    <Chart
      description={description}
      table={false}
      decorative
      className={size === 'lg' ? 'w-24 shrink-0' : 'w-12 shrink-0'}
    />
  );
}
