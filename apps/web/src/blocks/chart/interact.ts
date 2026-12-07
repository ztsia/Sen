// The interactions every kind shares (spec §9.8, D152, D163): a tap holds a point, a second tap on the same
// point opens what's behind it, a tap outside the chart or Escape lets go, and the legend hides a series.
// Kept as a pure reducer so it's tested without a browser; `useChartState` wraps it.
import type { PointRef } from './types';

export interface ChartState {
  held: { ref: PointRef; x: number; y: number } | null;
  hidden: ReadonlySet<string>;
}
export const initialState: ChartState = { held: null, hidden: new Set() };

export type ChartAction =
  | { type: 'tap'; ref: PointRef; x: number; y: number }
  | { type: 'release' }
  | { type: 'toggle'; key: string; seriesCount: number };

export const same = (a: PointRef, b: PointRef) => a.series === b.series && a.index === b.index;

/** What a tap does now: the first holds the point, a second on the same point asks to open it. */
export function tapOutcome(s: ChartState, ref: PointRef): 'hold' | 'open' {
  return s.held && same(s.held.ref, ref) ? 'open' : 'hold';
}

export function reduce(s: ChartState, a: ChartAction): ChartState {
  switch (a.type) {
    case 'tap':
      return { ...s, held: { ref: a.ref, x: a.x, y: a.y } };
    case 'release':
      return s.held ? { ...s, held: null } : s;
    case 'toggle': {
      const hidden = new Set(s.hidden);
      if (hidden.has(a.key)) hidden.delete(a.key);
      // the last visible series can't be hidden: an empty chart answers nothing
      else if (hidden.size < a.seriesCount - 1) hidden.add(a.key);
      return { ...s, hidden, held: null };
    }
  }
}
