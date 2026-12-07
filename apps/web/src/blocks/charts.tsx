import type { ReactNode } from 'react';
import { SenMark } from '@/components/look/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

// The chart base (patterns.md §4, the dataviz skill), on shadcn's Chart. Two ways to use colour, never
// mixed in one chart: focus and context (the look's accent, and a grey), the default; or separate
// series, chart-1 to chart-3 in the chart's own fixed order, a fourth thing folding into Other. Ordered
// steps use the sequential ramp. The hues are validated per look by docs/ui/directions/palette.mjs.
// Marks: 2 px lines, 4 px rounded data ends, a 2 px gap of the card between fills, markers of 8 px or
// more with a 2 px ring of the card. One axis, recessive. Text never wears a series colour.

/** A question, its chart, a one-line takeaway computed by code, and Ask Sen about this (D73). */
export function ChartCard({
  question,
  takeaway,
  children,
  table,
  onAskSen,
}: {
  question: string;
  takeaway: string;
  children: ReactNode;
  table: ReactNode;
  /** Opens Sen with this card's question started in its message box (§9, D135). */
  onAskSen?: (question: string) => void;
}) {
  return (
    <Card className="gap-3">
      <CardHeader>
        <CardTitle className="text-base leading-snug">{question}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {children}
        {table}
      </CardContent>
      <CardFooter className="flex-col items-start gap-1">
        <p className="text-sm text-muted-foreground">{takeaway}</p>
        {onAskSen ? (
          <Button variant="ghost" size="sm" className="-ml-3" onClick={() => onAskSen(question)}>
            <SenMark />
            Ask Sen about this
          </Button>
        ) : null}
      </CardFooter>
    </Card>
  );
}

export { ChartTable } from './chart/table';
export { Legend } from './chart/legend';
export { foldParts, type Part } from './chart/parts';

export { PaceChart } from './chart/adapters/line';
export { PaceSpark, Sparkline } from './chart/adapters/spark';
export { SpendCalendar } from './chart/adapters/calendar';
export { ColumnBars, type Column } from './chart/adapters/bar';
export { PartsBar } from './chart/adapters/stackedBar';
export { CategoryBars, type CategoryRow } from './chart/adapters/rankedBar';
export { BudgetMeter, GoalMeter, RankedBars } from './chart/adapters/meters';
export { GoalRing } from './chart/adapters/ring';
