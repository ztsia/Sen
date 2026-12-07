// The calendar kind: a month or a cycle as a grid of day cells, shaded by what was spent that day (the old
// SpendCalendar). A calendar is not a Recharts shape, so this file draws by hand and imports no Recharts.
import { addDays } from '@sen/core/cycles';
import { dateLabel, dayOfMonth, formatValue, weekdayOffset } from '../data';
import { roleColor, type SeqRole } from '../roles';
import type { KindProps } from '../types';

export const kind = 'calendar' as const;

/** The sequential ramp, least to most spent (patterns §4): a day with nothing in it is the lowest step. */
const RAMP: readonly SeqRole[] = ['seq1', 'seq2', 'seq3', 'seq4', 'seq5'];

/** The day letters over a Monday-first grid. */
const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/** A day's step on the ramp, 1 to 5, from its value against the cycle's busiest day. */
function stepOf(v: number, max: number): number {
  return Math.min(RAMP.length, Math.max(1, Math.ceil((RAMP.length * v) / max)));
}

/** Days in a run of days at or below the threshold; a day still to come is never in one. */
function inRun(days: (number | undefined)[], below: number | undefined): boolean[] {
  return days.map((v) => below !== undefined && v !== undefined && v <= below);
}

export function Render({ description: d, held, onPoint }: KindProps) {
  if (d.kind !== 'calendar') return null;
  const max = Math.max(1, ...d.days.map((v) => v ?? 0));
  const run = inRun(d.days, d.streakBelow);
  // with the first day's date the grid is Monday-first: blank cells before the first day, and each cell numbered by its date
  const offset = d.start ? weekdayOffset(d.start) : 0;
  const tap = (index: number, at: { clientX: number; clientY: number }) => onPoint({ series: 'day', index }, at);
  return (
    <div className="flex flex-col gap-2">
      <div role="group" aria-label={d.label} className="grid w-full max-w-[276px] grid-cols-7 gap-1">
        {d.start
          ? LETTERS.map((letter, i) => (
              <div key={`letter-${i}`} aria-hidden="true" className="text-center text-xs text-muted-foreground">
                {letter}
              </div>
            ))
          : null}
        {d.start ? Array.from({ length: offset }, (_, i) => <div key={`blank-${i}`} aria-hidden="true" />) : null}
        {d.days.map((v, i) => {
          const step = v === undefined ? 0 : stepOf(v, max);
          const isHeld = held?.series === 'day' && held.index === i;
          const date = d.start ? addDays(d.start, i) : undefined;
          // a run's underline joins the next day's when both are in it, and in the same row
          const joins = run[i] && run[i + 1] && (offset + i + 1) % 7 !== 0;
          const spent = v === undefined ? 'not yet' : formatValue(d.unit, v);
          return (
            <div
              key={i}
              role="button"
              tabIndex={0}
              aria-label={date ? `${dateLabel(date, true)}, ${spent}` : `Day ${i + 1}, ${spent}`}
              onClick={(e) => tap(i, e)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                e.preventDefault();
                const r = e.currentTarget.getBoundingClientRect();
                tap(i, { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 });
              }}
              className="tap relative flex aspect-square items-start rounded-[6px] p-1 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
              style={{
                background: v === undefined ? undefined : roleColor(RAMP[step - 1] ?? 'seq1'),
                border: v === undefined ? '1px solid var(--border)' : undefined,
                color: step >= 3 ? 'var(--card)' : 'var(--muted-foreground)',
                outline: isHeld ? '2px solid var(--foreground)' : undefined,
                outlineOffset: isHeld ? '1px' : undefined,
              }}
            >
              {date ? dayOfMonth(date) : i + 1}
              {run[i] ? (
                <span
                  aria-hidden="true"
                  className="absolute -bottom-[3px] left-0 h-0.5"
                  style={{ width: joins ? 'calc(100% + 4px)' : '100%', background: 'var(--foreground)' }}
                />
              ) : null}
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-1 text-xs text-muted-foreground" aria-hidden="true">
        <span className="mr-1">Less</span>
        {RAMP.map((k) => (
          <span key={k} className="h-2.5 w-4 rounded-[3px]" style={{ background: roleColor(k) }} />
        ))}
        <span className="ml-1">More</span>
      </div>
    </div>
  );
}
