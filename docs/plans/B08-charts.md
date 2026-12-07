# Plan: B08 · Charts on shadcn's Chart

Brief: `docs/briefs/B08-charts.md`. Branch `B08/charts`. Written by the main session (Sonnet, Opus advisor)
before any build. Revised at most once, in a commit; the PR lists every deviation.

## What the code showed (7 Dec), where it differs from the brief

- `PaceChart`, `PartsBar`, `CategoryBars` and `ColumnBars` **already run on Recharts**, imported
  eagerly by `blocks/charts.tsx`. The hand-drawn ones are `PaceSpark`, `Sparkline`, `SpendCalendar`,
  `BudgetMeter`, `GoalMeter`, `RankedBars`' share bar and `GoalRing`. So units 3 and 4 are moves
  onto the one component, not rewrites, and the lazy chunk is a real change in what first loads.
- `recharts` 3.8 and shadcn's `chart.tsx` are already in. The CategoryBars tick shape already exists
  (`charts.tsx` 312–344): unit 4's "shape" is extracting it.

## The owner's rulings, 7 Dec (recorded as D163)

1. **A chart need not look pixel-for-pixel like the old SVG.** The same question, colour roles, takeaway
   and table; Recharts' own geometry is fine. `qa-diff` still has to show changes only inside chart
   areas, and the eyes pass judges each chart on its own.
2. **The tap popover closes on a tap outside the chart** (and on Escape), and **is never cut off**: not by
   the card, the screen's edge, the tab bar, Sen's button or a sheet. Proven in a real browser for the
   first and last point of every kind, not assumed. **Mechanism (decided in unit 1):** shadcn's `Popover`
   (Radix, portaled to the body), anchored to an invisible element at the held point inside the chart's
   box, so it follows a scroll. Radix gives outside-tap dismissal, Escape and collision avoidance;
   `collisionPadding` clears the tab bar, Sen's button and the safe area; its z-index sits above a sheet.
   `ChartTooltipContent` is the body, handed the point's payload by our own code. Recharts' own
   `Tooltip` is off.

## Shape (written by the main session, unit 1)

```
blocks/charts.tsx          ChartCard, ChartTable, Legend, foldParts, meters stay; re-exports the adapters,
                           so no screen's import changes
blocks/chart/types.ts      ChartDescription: a union on `kind` (13), Series, Point, Role
blocks/chart/roles.ts      role → colour: accent, context, s1–s6, seq-1–5, warning → one ChartConfig;
                           `SERIES_SLOTS` (3 until unit 1a says more) is the one constant `foldParts` and
                           every kind read
blocks/chart/interact.ts   one hook: hold a point, second tap opens `onOpen(point)`, outside-tap and
                           Escape close, legend hides a series, range switch
blocks/chart/chart.tsx     <Chart description />: sized box on the card's surface, lazy kind, legend,
                           ChartTable, takeaway. Imports neither Recharts nor `ui/chart.tsx` (which
                           imports Recharts at its top): the sized box, the popover shell and the
                           interaction hook stay out of the chunk. `data-kind` on the box, and
                           `data-ready` once the kind has mounted: QA, trees and the popover check wait on it
blocks/chart/recharts.tsx  the lazy chunk's entry; finds kinds with import.meta.glob('./kinds/*.tsx')
blocks/chart/kinds/<k>.tsx one kind: `export const kind`, `export function Render`
blocks/chart/adapters/<k>.tsx   screen data → description, and the old component names (PaceChart …)
blocks/chart/examples/<k>.ts    descriptions for the gallery, one file a kind
dev/chart-gallery.tsx      every example in every look, by import.meta.glob (no shared file to conflict on)
```

Globs mean units 2–7 add files and edit none that another unit owns.

## Units

The brief's numbers (1–8) are kept; the extras are 0, 1a and 1b. Deviations from the brief are listed at the end.

| # | unit | what | who | model | after |
|---|---|---|---|---|---|
| 1a | Palette to six | New hues 4–6 in `docs/ui/directions/palette.mjs`, solved per look; every pair in all twelve pairs with the `dataviz` validator; `pnpm looks`; patterns §4 updated; `SERIES_SLOTS` set to what passes. **If fewer than six pass the build does not stop:** ship what passes, record it in the handoff for the owner, keep building | main | Sonnet | – |
| 1 | **Seam** + line kind | Everything under *Shape*; the interactions with the popover; the lazy chunk with a sized box, a ready flag, a preload after first paint, and the chunk in the service worker's precache (offline cold start); the **line** kind finished as the example, `PaceChart` on it; the gallery; pure tests (roles, hold and second-tap state). **Then `build.firstScreenJsBytes` is checked before anyone is briefed** | main | Sonnet | 1a (s4–s6 only) |
| 1b | Popover check | A Playwright check on the gallery, at 390×844 and 360×640: per kind, tap the first and last point and the highest and lowest; the popover is fully inside the viewport, above the tab bar's top, not under Sen's button, and `elementFromPoint` at its four corners returns the popover; a tap outside closes it, Escape closes it, a second tap on the same point calls `onOpen`. Written by Haiku to these criteria, **run on the line kind first**, run by the main session | Haiku | Haiku | 1 |
| 2 | Spark and calendar | `spark` (`PaceSpark`, `Sparkline`), `calendar` (`SpendCalendar` kept as a hand-drawn grid inside the kind; a comment says why) | Haiku | Haiku | 1 |
| 3 | Bar and stacked bar | `bar` (`ColumnBars`: latest in accent, dashed reference, negatives coloured, value labels), `stackedBar` (`PartsBar`; amounts or shares) | Haiku | Haiku | 1 |
| 4 | Ranked bar | `rankedBar` (`CategoryBars`, top N with *and N more*, the typical tick). Main extracts the tick's custom shape first (`charts.tsx` 312–344) | Haiku | Haiku | 1, shape by main |
| 5 | Ring and meters | `ring` (`GoalRing` as `RadialBarChart`, one or several with a total) and the `Progress` meters (`BudgetMeter`, `GoalMeter`, `RankedBars`' share bar), the cycle tick and the warning state kept | Haiku | Haiku | 1 |
| 6 | Area, donut, bars with a line | `area` (single, stacked, shares of 100%), `donut` (total in the middle, one highlighted), `barLine` (a second axis only when units differ). Main sets each one's geometry first | Haiku | Haiku | 1, shape by main |
| 7 | Treemap, waterfall, flow | `treemap`, `waterfall` (stacked bar over a transparent base), `flow` (Recharts `Sankey`). Main sets each one's layout first | Haiku | Haiku | 1, shape by main |
| 8 | Review and QA | Review every report and diff; re-record trees (`e2e:trees`); `pnpm test`, `typecheck`, `lint`, `e2e`; `qa verify`; `qa-diff`; `e2e:lived` (it has an offline journey); `frame-times`; usage log; handoff; PR | main | Sonnet | 1b–7 |

**Rules in every Haiku brief (units 1b–7):** it runs `typecheck`, `lint` and `test` only, never `pnpm e2e`,
`vite preview` or `test:db` (the port rules in `CLAUDE.md`); it never commits, so the main session
reviews each report and diff first; it owns only the files its row names; no zod value-import in the web
app (CSP). The description type is exported type-only from `packages/core` when B27's `show_chart` needs
it, so no runtime import crosses.

Units 2–7 run in parallel in the background, each owning only its own `kinds/`, `adapters/` and
`examples/` files (the gallery and the kind registry find them by glob). Unit 1b starts when unit 1's
line kind is in.

## Order

1a first (its result sets `SERIES_SLOTS`), then 1, with the first-screen bytes checked before fan-out. 1's line kind is reviewed once; 2–7 copy it. A Haiku
unit that misses twice on one point goes to Sonnet with a `Sonnet because:` line (D158).

## Checks that decide

Brief's *Done when* 1–7, with the rulings above: parity is by role and takeaway, not by pixel. Also:
the popover check (unit 1b) passes for all thirteen kinds in light and dark in two looks; the first
screen's code does not grow (`build.firstScreenJsBytes`).

## Deviations from the brief

- Four charts were already on Recharts; the work for them is the move, not a rewrite.
- Files are in `blocks/chart/` (singular, a folder), not `blocks/charts/recharts.tsx`; the lazy entry is
  `blocks/chart/recharts.tsx`.
- Units 0, 1a and 1b are added; the brief's 1–8 keep their numbers (its 8 is the main session's review).
- The popover is shadcn's `Popover`, not Recharts' `Tooltip` (D163).
- Looks match by role and takeaway, not pixel (D163), where the brief says *reads exactly as before*.
- If fewer than six series colours pass, the build continues with the slots that do (the brief says
  *the slice reports*; the build does not stop to ask).
