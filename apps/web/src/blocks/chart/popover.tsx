import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover';
import type { PointView } from './data';
import { roleColor } from './roles';

// The held point's popover (D163), in its own lazy chunk with Radix's popper: the shell loads it when a
// point is first held. shadcn's Popover is portaled to the body, so no card, sheet or scroll area clips it.

export default function HeldPopover({
  title,
  view,
  x,
  y,
  boundary,
  padding,
  inside,
  onClose,
  onShowPayments,
}: {
  title: string;
  view: PointView;
  /** The held point, in the chart box's own coordinates: the anchor sits there and follows a scroll. */
  x: number;
  y: number;
  boundary: Element[];
  padding: { top: number; right: number; bottom: number; left: number };
  /** True for a node inside the chart's box: a tap there moves the held point instead of closing it. */
  inside: (n: Node) => boolean;
  onClose: () => void;
  onShowPayments?: () => void;
}): ReactNode {
  return (
    <Popover open onOpenChange={(o) => !o && onClose()}>
      <PopoverAnchor asChild>
        <span
          aria-hidden="true"
          data-slot="chart-anchor"
          className="pointer-events-none absolute size-px"
          style={{ left: x, top: y }}
        />
      </PopoverAnchor>
      <PopoverContent
        side="top"
        align="center"
        sideOffset={14}
        collisionBoundary={boundary}
        collisionPadding={padding}
        hideWhenDetached
        aria-label={title}
        data-slot="chart-popover"
        onInteractOutside={(e) => {
          if (e.target instanceof Node && inside(e.target)) e.preventDefault();
        }}
      >
        <div className="flex flex-col gap-1.5 text-sm">
          <p className="font-medium">{view.title}</p>
          <ul className="flex flex-col gap-1">
            {view.rows.map((r) => (
              <li key={r.key} className="flex items-center justify-between gap-4">
                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                  {r.role ? (
                    <span
                      aria-hidden="true"
                      className="size-2.5 shrink-0 rounded-[3px]"
                      style={{ background: roleColor(r.role) }}
                    />
                  ) : null}
                  {r.label}
                </span>
                <span className="num font-semibold">{r.value}</span>
              </li>
            ))}
          </ul>
          {onShowPayments ? (
            <Button variant="ghost" size="sm" className="-mx-2 justify-start" onClick={onShowPayments}>
              Show payments
            </Button>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  );
}
