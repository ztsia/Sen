# B08 · how a chart kind is built

Read with `docs/plans/B08-charts.md`. The finished example is **`apps/web/src/blocks/chart/kinds/line.tsx`**
(with `adapters/line.tsx`, `examples/line.ts`). Read it, `types.ts`, `roles.ts`, `data.ts` and `chart.tsx`
before writing anything; copy their shape. Do not edit any of those, `charts.tsx`, or `interact.ts`.

## A kind is three files

| File | Holds |
|---|---|
| `blocks/chart/kinds/<kind>.tsx` | `export const kind = '<kind>' as const;` and `export function Render(props: KindProps)`. First line of `Render` narrows: `if (d.kind !== '<kind>') return null;` |
| `blocks/chart/adapters/<kind>.tsx` | Where a screen already has a component for this (`PaceSpark`, `ColumnBars`…): the **same name and props**, which build the description and return `<Chart description={…} table={false} />`. The screens bring their own `ChartTable`. A kind with no old component has no adapter file |
| `blocks/chart/examples/<kind>.ts` | `export const examples: Record<string, <Kind>Chart>`: at least two descriptions that show the kind's variants. The gallery finds them by glob, one card each. Static numbers, integer sen; the `takeaway` text must be true of the data |

## Rules that hold for every kind

- **Colour by role only:** `roleColor(role)` and a `ChartConfig` whose entry per series has `color: roleColor(role)`;
  inside the chart read it as `var(--color-<key>)`. Never a hex, never `var(--chart-1)` typed by hand.
  Accent and context for focus; `s1`–`s3` for separate series; `seq1`–`seq5` for ordered steps. **Text never
  wears a series colour:** `var(--foreground)` or `var(--muted-foreground)`, 12 px.
- **Marks (patterns §4):** lines 2 px, round caps; bars a 4 px rounded data end, anchored to the baseline; 2 px
  gap of the card between touching fills (`stroke="var(--card)" strokeWidth={2}`); markers 8 px or more with
  a 2 px ring of `var(--card)`; one recessive axis, labels only, no grid; a tick over a bar is `foreground`
  with a ring of the card.
- **No animation:** `isAnimationActive={false}` on every Recharts series.
- **Hidden series** (`props.hidden`, from the legend) are left out of the drawing, and out of the axis range.
- **A tap** reports `onPoint({ series, index }, event)` and draws nothing else for the tap (the shell shows the
  popover): `series` is `COLUMN` (`'*'`, from `../data`) for a whole x-column, or the part/row/node key; `index`
  its place. Cartesian charts (line, area, bar, stackedBar, barLine) copy line.tsx: an inert
  `<Tooltip trigger="click" content={() => null} cursor={false} />` in the chart (Recharts only works out the
  tapped column with one) and the chart's `onClick`, taking the index from `state.activeLabel` with
  `d.x.indexOf(String(state.activeLabel))`. Other kinds (Pie, Treemap, Sankey, hand-drawn svg) use the
  element's own `onClick` and the event's `clientX`/`clientY`.
- **A held point is marked** (`props.held`): a ring or outline of `var(--foreground)`, 2 px, on the held bar, arc,
  cell or node; or the ring marker line.tsx draws.
- **Keyboard and screen reader:** Recharts' `accessibilityLayer` on its charts; a hand-drawn tap target is
  `role="button"` with `tabIndex={0}`, an `aria-label` in words with its figure, and Enter/Space report the
  same `onPoint`. The table behind the chart is the shell's.
- **Sizes:** the shell fixes the box's height from `heightOf(description)` in `data.ts`; render at
  `className="aspect-auto size-full"` in a `ChartContainer` with `initialDimension={{ width: 320, height: <that> }}`.
  A kind whose height is `null` sizes itself.
- **Money is integer sen** and never a float: no `Number(…)`, `parseInt`, `parseFloat` (lint refuses them).
  Show amounts with `formatValue(d.unit, v)` (from `../data`), never by hand. Ratios for geometry are fine.
- **Never import** `@sen/core/views`, `sync` or `commands` (zod trips the CSP). Import `recharts` only in a file
  under `kinds/`.
- A short comment on the first line of each file says what the kind is for. Comments say why, not what.

## Looking at it (your own port)

`pnpm --filter @sen/web exec vite --port <yours> --host 127.0.0.1 &`, then
`node /tmp/claude-0/s/876758113753/scratchpad/shot.js <port> "<example id prefix>" <out.png>` (taps the
chart's middle twice and screenshots the card, the popover and the page at 390×844; the example id is
`<file>: <name>`, e.g. `line: against last cycle`). Read the PNG. Stop your server when done
(`pkill -f "vite --port <yours>"`). **Never** run `pnpm e2e`, `vite preview`, `pnpm build` in a way that
writes `apps/web/dist`, or `test:db`.

## Checks

From `/home/user/Sen`: `pnpm typecheck`, `pnpm lint` (it must end clean, `--max-warnings 0`),
`pnpm exec prettier --write <your files only>`, and `pnpm test` if you wrote a test.
