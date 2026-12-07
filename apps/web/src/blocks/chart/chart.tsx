import * as React from 'react';
import { cn } from '@/lib/utils';
import { heightOf, legendOf, pointView, tableOf } from './data';
import { initialState, reduce, tapOutcome } from './interact';
import { ChartTable } from './table';
import type { ChartDescription, KindProps, PointRef } from './types';

// The one chart (spec §9.8, D151, D152). This file draws no geometry and imports neither Recharts nor
// `ui/chart.tsx` (which imports it): the box, the legend and the table are the shell, in the first screen's
// code; the kinds (`./recharts`), the popover and the range switch are lazy chunks, fetched when the first
// chart mounts (a preload after first paint cost every screen 2 MB of heap and slowed first taps: QA, B08).
// Until it arrives the box keeps its final height, so nothing jumps.

const Kinds = React.lazy(() => import('./recharts'));
const HeldPopover = React.lazy(() => import('./popover'));
const RangeSwitch = React.lazy(() => import('./range'));

/** Where the popover may sit: above the tab bar and Sen's button, inside the screen (D163). */
function popoverBounds(): {
  boundary: Element[];
  padding: { top: number; right: number; bottom: number; left: number };
} {
  const region = document.querySelector('.screen-region');
  const fab = document.querySelector('.fab');
  const fabH = fab ? fab.getBoundingClientRect().height + 12 : 0;
  return { boundary: region ? [region] : [], padding: { top: 8, right: 16, bottom: 8 + fabH, left: 16 } };
}

export interface ChartProps {
  description: ChartDescription;
  /** A second tap on the held point, or *Show payments*: the screen opens what's behind it. */
  onOpen?: (ref: PointRef) => void;
  onRange?: (key: string) => void;
  /** The table behind the chart; a screen that brings its own passes false. */
  table?: boolean;
  /** A picture only, inside a row that is itself the button (a goal's ring): nothing in it takes focus or a tap, and it is hidden from a screen reader. */
  decorative?: boolean;
  className?: string;
}

export function Chart({ description: d, onOpen, onRange, table = true, decorative = false, className }: ChartProps) {
  const [state, dispatch] = React.useReducer(reduce, initialState);
  const stateRef = React.useRef(state);
  stateRef.current = state;
  const box = React.useRef<HTMLDivElement>(null);
  const [ready, setReady] = React.useState(false);
  const [bounds, setBounds] = React.useState(popoverBounds);
  const onReady = React.useCallback(() => setReady(true), []);

  const onPoint = React.useCallback<KindProps['onPoint']>(
    (ref, at) => {
      if (tapOutcome(stateRef.current, ref) === 'open' && onOpen) return onOpen(ref);
      const r = box.current?.getBoundingClientRect();
      if (!r) return;
      setBounds(popoverBounds());
      dispatch({ type: 'tap', ref, x: at.clientX - r.left, y: at.clientY - r.top });
    },
    [onOpen],
  );

  const height = heightOf(d);
  const legend = legendOf(d);
  const seriesCount = legend.length;
  const view = state.held ? pointView(d, state.held.ref, state.hidden) : null;
  const open = !!state.held && !!view;

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {d.ranges ? (
        <React.Suspense fallback={<div className="h-8" />}>
          <RangeSwitch ranges={d.ranges} onRange={onRange} />
        </React.Suspense>
      ) : null}
      <div
        ref={box}
        data-slot="chart-box"
        data-chart-kind={d.kind}
        data-ready={ready ? 'true' : undefined}
        className="relative w-full"
        style={height === null ? undefined : { height }}
        {...(decorative ? { inert: true, 'aria-hidden': true } : {})}
      >
        <React.Suspense fallback={null}>
          <Kinds
            description={d}
            hidden={state.hidden}
            held={state.held?.ref ?? null}
            onPoint={onPoint}
            onReady={onReady}
          />
        </React.Suspense>
        {open && state.held && view ? (
          <React.Suspense fallback={null}>
            <HeldPopover
              title={d.title}
              view={view}
              x={state.held.x}
              y={state.held.y}
              boundary={bounds.boundary}
              padding={bounds.padding}
              inside={(n) => !!box.current?.contains(n)}
              onClose={() => dispatch({ type: 'release' })}
              onShowPayments={
                onOpen
                  ? () => {
                      const ref = state.held!.ref;
                      dispatch({ type: 'release' });
                      onOpen(ref);
                    }
                  : undefined
              }
            />
          </React.Suspense>
        ) : null}
      </div>
      {legend.length ? (
        <ul className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground" aria-label="Legend">
          {legend.map((it) => (
            <li key={it.key}>
              <button
                type="button"
                aria-pressed={!state.hidden.has(it.key)}
                onClick={() => dispatch({ type: 'toggle', key: it.key, seriesCount })}
                className="tap relative inline-flex min-h-8 items-center gap-1.5 rounded-sm py-1.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none aria-[pressed=false]:opacity-50"
              >
                <span
                  aria-hidden="true"
                  className={it.line ? 'h-0.5 w-3.5 rounded-full' : 'size-2.5 rounded-[3px]'}
                  style={{ background: it.color }}
                />
                {it.label}
                {it.total ? <span className="num font-semibold text-foreground">{it.total}</span> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {table ? <ChartTable {...tableOf(d)} /> : null}
    </div>
  );
}
