# Handoff

## Where things stand (7 Dec)

**B08 · Charts** is built and QA'd on branch `B08/charts`; its PR to `main` is open and waits for the owner's merge. Next:
**B09 · The template engine** (`docs/briefs/B09-template-engine.md`), run on **Opus** (`/model opus`): its parsing feeds money.

- **What B08 did:** every chart is one `<Chart description …>` in `apps/web/src/blocks/chart/` (13 kinds, each a lazy
  chunk; the shell imports neither Recharts nor `ui/chart.tsx`). The old SVG charts (`GoalRing`, `PaceSpark`, `Sparkline`,
  `SpendCalendar`, the meters) are adapters over it. `blocks/chart/examples/` has one example per kind and `/dev/gallery`
  draws them. The popover is shadcn's `Popover`, held on a first tap, opened on a second, released by an outside tap or
  Escape, and kept inside `.screen-region` (D163).
- **QA:** `qa/B08-charts/verdict.md` is **NEEDS YOU** at 45ce212 (seven criteria the engine can't prove by itself); each is
  answered from the session's own runs in `qa/B08-charts/ledger.md`. Since the verdict: the legend's row gap, the idle
  preload of the charts chunk removed, the dense-chart exemption (code and `patterns.md` §4). Full `pnpm e2e` was green
  except the 10 failures fixed after; `e2e:lived` 24/24; `qa-diff` 0 check findings; security review clean.
  Not re-run after those fixes: `qa verify` (a new round would be incremental).

## Open with the owner (decide when you merge)

1. **Series colours: 3, not 6.** Six couldn't pass the palette checks (about 1,900 candidates searched); `SERIES_SLOTS = 3`.
   More than three series needs shades or patterns: your call. Recorded in `patterns.md` §4.
2. **Treemap, flow, waterfall and barLine** are built and in the gallery, but no screen uses them. Does Insights want one? A screen
   that does must also list the same figures as rows (dense shapes are under 48 px, the one exemption).
3. **The calendar** starts day 1 top-left, with no weekday offset. Want weekdays?
4. **A ring with no target** reads as a full ring with no centre text. Right?
5. **One metric flag stands:** the Insights *Budgets* tab settles in 868 ms (main: 314 ms), under the 1000 ms limit.

## Deviations the PR explains

Four charts were already on Recharts (`PaceChart`, `PartsBar`, `CategoryBars`, `ColumnBars`). The folder is `blocks/chart/`, not
`blocks/charts/recharts.tsx`. Looks are by role, not pixel (D163). Units 0, 1a and 1b were added; units 1, 1a, 8 were the main
session's, 1b was reworked by it, and U3, U6, U7 had small main fixes. The waterfall has no connectors. There is no idle
preload (it cost every screen 2 MB of heap and slowed first taps).

## First, next session

1. `git fetch origin && git ls-remote --heads origin 'B09/*'`; continue or create `B09/template-engine` from `origin/main`
   (after B08's merge, or from `B08/charts` if the owner hasn't merged yet).
2. Read `docs/briefs/B09-template-engine.md`, `docs/modules.md`, D87, D108.
3. Money is integer sen; lint bans `Number()`/`parseInt`/`parseFloat`: use `percent()` from `@sen/core/money`.

## Don't argue again

D163 (looks by role; the popover closes on an outside tap and is never cut off). The chart's tap model (hold, open, release).
Shape versus fill: Haiku writes the kinds, main writes the seam.

## Facts

- QA runs: `qa verify --spec docs/briefs/B08-charts.md --security`; then `node scripts/qa-diff.mjs --out qa-artifacts/<branch>/diff`,
  `pnpm --filter @sen/web e2e:lived`, `pnpm e2e` in the background, nothing at the same time (ports, CPU).
- A stale preview server from a killed e2e run holds 4173/4174: kill it before the next run.
