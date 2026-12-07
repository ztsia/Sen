// The meters (B08, U5): a budget's spent against its cap, a goal's saved against its target, and ranked
// rows. Not charts and not kinds: each is shadcn's Progress with its figures in words, so the same props as
// the components they replace. The cycle tick and the warning are kept; the bars keep a visible sliver.
import type { ReactNode } from 'react';
import { TriangleAlertIcon } from 'lucide-react';
import { formatSen, percent } from '@sen/core/money';
import { Progress } from '@/components/ui/progress';

/** A part of a whole as a whole percent for a bar's width, capped at the bar: a share read by `percent`, never an amount. */
function widthOf(part: number, whole: number): number {
  return whole > 0 ? Math.min(100, percent(part / whole)) : 0;
}

/**
 * A budget's meter: spent against its cap, with a tick where the cycle is. At risk, it takes the
 * warning colour, always with its icon and words (patterns.md §4).
 */
export function BudgetMeter({
  label,
  sen,
  cap,
  cycleShare,
}: {
  label: string;
  sen: number;
  cap: number;
  cycleShare: number;
}) {
  const share = sen / cap;
  const risk = share > cycleShare + 0.1;
  return (
    <div className="flex flex-col gap-1">
      {/* the figures drop under the label when both don't fit, as with large text (QA B04 redesign run 3, 5) */}
      <div className="flex flex-wrap justify-between gap-x-3 text-base">
        <span className="min-w-0 wrap-anywhere">{label}</span>
        <span className="num ml-auto text-right text-muted-foreground">
          {formatSen(sen)} of {formatSen(cap)}
        </span>
      </div>
      <div className="relative flex h-3 w-full items-center">
        <Progress
          aria-label={`${label}: spent of the cap`}
          value={widthOf(sen, cap)}
          tone={risk ? 'warning' : 'accent'}
        />
        {/* the cycle's tick: a 2 px foreground mark with a 2 px ring of the card, over the bar (patterns §4) */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 rounded-full bg-foreground ring-2 ring-card"
          style={{ left: `${percent(cycleShare)}%` }}
        />
      </div>
      {risk ? (
        <span className="inline-flex items-center gap-1.5 text-sm text-money-warning">
          <TriangleAlertIcon className="size-4 shrink-0" aria-hidden="true" />
          {sen > cap
            ? `Over by ${formatSen(sen - cap)}`
            : `At risk: ${percent(share)}% spent, ${percent(cycleShare)}% of the cycle gone`}
        </span>
      ) : (
        <span className="text-sm text-muted-foreground">On track</span>
      )}
    </div>
  );
}

/** Focus and context, ranked: the first row in the accent, the rest in the grey, each with its figures in words beside it. */
export function RankedBars({ rows }: { rows: { label: string; share: number; detail: ReactNode }[] }) {
  return (
    <ol className="flex flex-col gap-3">
      {rows.map((r, i) => (
        <li key={r.label} className="flex flex-col gap-1">
          <div className="flex justify-between gap-3 text-base">
            <span className="min-w-0 wrap-anywhere">{r.label}</span>
            <span className="shrink-0 text-right text-muted-foreground">{r.detail}</span>
          </div>
          <Progress
            aria-label={r.label}
            value={Math.max(3, percent(Math.min(1, r.share)))}
            tone={i === 0 ? 'accent' : 'context'}
          />
        </li>
      ))}
    </ol>
  );
}

/**
 * A goal's meter: saved against its target, in the accent. Not a risk meter: it has no cycle tick and
 * never takes the warning colour, because a goal that's behind isn't an alarm (§10).
 */
export function GoalMeter({ label, saved, target }: { label: string; saved: number; target: number }) {
  const share = target > 0 ? Math.min(1, saved / target) : 0;
  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap justify-between gap-x-3 text-base">
        <span className="min-w-0 wrap-anywhere">{label}</span>
        <span className="num ml-auto text-right text-muted-foreground">
          {formatSen(saved)} of {formatSen(target)}
        </span>
      </div>
      <Progress
        aria-label={`${label}: saved of the target`}
        value={saved > 0 ? Math.max(3, widthOf(saved, target)) : 0}
      />
      <span className="text-sm text-muted-foreground">{percent(share)}% saved</span>
    </div>
  );
}
