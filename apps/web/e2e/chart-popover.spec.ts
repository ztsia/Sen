import { readdirSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { open } from './helpers';

// D163: a held point's popover is never cut off by its card, the screen's edge, the tab bar or Sen's button,
// and it closes on a tap outside the chart and on Escape. Every example the dev gallery shows is checked at
// two phone sizes, with touch. The examples are read from blocks/chart/examples when the run starts, the
// same files the gallery globs, so a new example gets its tests without an edit here.

const VIEWPORTS = [
  { name: '390×844', width: 390, height: 844 },
  { name: '360×640', width: 360, height: 640 },
];

const IDLE = 'A second tap on a held point opens what is behind it.';
/** Examples that draw no point by design. */
const NOTHING_TO_TAP = new Set(['ring: one ring no target']);

// floating-ui places the popover on device pixels, so its edge can sit a fraction of a pixel past the line
// the padding asks for (seen at 374.19 px against 374). A pixel either way isn't a cut-off.
const EDGE = 1;

/** Kinds with no point to tap at the middle of the drawing: a tap goes a quarter and three quarters across. */
const NO_CLEAR_POINTS = new Set(['treemap', 'flow']);

/** Kinds whose taps land only on a drawn shape (a bar, a sector, a day), so a tap goes to the first, middle and last one. */
const SHAPE_KINDS = new Set(['calendar', 'donut', 'rankedBar', 'ring', 'waterfall']);
const SHAPES =
  '.recharts-bar-rectangle path, .recharts-sector:not(.recharts-radial-bar-background-sector), [role="button"]';

/**
 * A tap: a fraction of the chart box's width and height; the first, middle or last drawn shape; or a fraction
 * of the way along the drawn line (a spark's line stops at today, so the box's right half is empty).
 */
type Spot = readonly [number, number] | { pick: 'first' | 'middle' | 'last' } | { along: number };

function spotsOf(kind: string): { names: string[]; taps: Spot[]; middle: Spot } {
  if (SHAPE_KINDS.has(kind))
    return {
      names: ['the first shape', 'the last shape', 'the middle shape', 'the first shape, again'],
      taps: [{ pick: 'first' }, { pick: 'last' }, { pick: 'middle' }, { pick: 'first' }],
      middle: { pick: 'middle' },
    };
  if (kind === 'spark')
    return {
      names: ['near the line start', 'near the line end', 'along the line middle', 'near the line start, again'],
      taps: [{ along: 0.06 }, { along: 0.94 }, { along: 0.5 }, { along: 0.06 }],
      middle: { along: 0.5 },
    };
  if (NO_CLEAR_POINTS.has(kind))
    return {
      names: ['a quarter across', 'three quarters across', 'a quarter across, again', 'three quarters across, again'],
      taps: [
        [0.25, 0.5],
        [0.75, 0.5],
        [0.25, 0.5],
        [0.75, 0.5],
      ],
      middle: [0.25, 0.5],
    };
  return {
    // the middle is a little right of centre: with an even number of columns, the exact centre is the line
    // between two of them, and a tap there may go to either
    names: ['the first point', 'the last point', 'the middle column, upper part', 'the middle column, lower part'],
    taps: [
      [0.06, 0.5],
      [0.94, 0.5],
      [0.56, 0.3],
      [0.56, 0.7],
    ],
    middle: [0.56, 0.5],
  };
}

// Every example the gallery shows: one file in blocks/chart/examples per kind, each exporting `examples`.
const EXAMPLES_DIR = '../src/blocks/chart/examples/';
interface Example {
  id: string;
  kind: string;
}
const examples: Example[] = [];
for (const file of readdirSync(new URL(EXAMPLES_DIR, import.meta.url))
  .filter((f) => f.endsWith('.ts'))
  .sort()) {
  // the path is a file this repo's examples folder lists just now, never input, so the import is no risk
  // eslint-disable-next-line no-unsanitized/method
  const mod = (await import(`${EXAMPLES_DIR}${file}`)) as { examples: Record<string, { kind: string }> };
  for (const [name, d] of Object.entries(mod.examples))
    examples.push({ id: `${file.replace('.ts', '')}: ${name}`, kind: d.kind });
}

const card = (page: Page, id: string) => page.locator(`[data-chart-example=${JSON.stringify(id)}]`);
const popover = (page: Page) => page.locator('[data-slot=chart-popover]');

/** Where the card sits on screen for a tap: its centre, or its top or bottom edge. */
type Place = ScrollLogicalPosition;

/** Scrolls the card to its place, and waits until its chart has mounted. */
async function settle(page: Page, ex: Example, place: Place): Promise<Locator> {
  const c = card(page, ex.id);
  await expect(c).toHaveCount(1);
  await c.evaluate((el, b) => el.scrollIntoView({ block: b }), place);
  const box = c.locator('[data-slot=chart-box]');
  await expect(box).toHaveAttribute('data-ready', 'true');
  await expect(box).toHaveAttribute('data-chart-kind', ex.kind);
  return c;
}

/**
 * A touch at a spot of the chart box, then the wait the check needs. The card goes back to its place first:
 * a tap on the heading may have scrolled a tall card's top out of view.
 */
async function where(c: Locator, spot: Spot, place: Place = 'center'): Promise<[number, number]> {
  await c.evaluate((el, b) => el.scrollIntoView({ block: b }), place);
  const box = c.locator('[data-slot=chart-box]');
  const b = await box.boundingBox();
  if (!b) throw new Error('the chart box has no size on screen');
  let x: number;
  let y: number;
  if ('pick' in spot) {
    // drawn shapes of a useful size, in drawing order (a hair-thin bar is no target for a finger); where a
    // shape is hit is found by looking at what the page has under the points of a grid across it, since the
    // middle of a ring's arc is its hole
    const shapes = box.locator(SHAPES);
    const sized = await shapes.evaluateAll((els) =>
      els.flatMap((el, i) => {
        const r = el.getBoundingClientRect();
        return r.width < 8 || r.height < 8 ? [] : [i];
      }),
    );
    const want = spot.pick === 'first' ? 0 : spot.pick === 'last' ? sized.length - 1 : Math.floor(sized.length / 2);
    const index = sized[want];
    if (index === undefined) throw new Error('the chart draws no shape to tap');
    const hit = await shapes.nth(index).evaluate((el) => {
      const r = el.getBoundingClientRect();
      const cx = r.x + r.width / 2;
      const cy = r.y + r.height / 2;
      const on = (x: number, y: number) => {
        const top = document.elementFromPoint(x, y);
        return !!top && (el === top || el.contains(top));
      };
      // the grid points on the shape, each scored by how many of the points 3 px around it are on it too, so
      // the pick is well inside the shape and not on its edge
      const hits: { at: [number, number]; score: number; dist: number }[] = [];
      for (let i = 1; i <= 11; i++)
        for (let j = 1; j <= 11; j++) {
          const x = r.x + (r.width * i) / 12;
          const y = r.y + (r.height * j) / 12;
          if (!on(x, y)) continue;
          let score = 0;
          for (const dx of [-3, 0, 3]) for (const dy of [-3, 0, 3]) if (on(x + dx, y + dy)) score++;
          hits.push({ at: [x, y], score, dist: Math.hypot(x - cx, y - cy) });
        }
      hits.sort((a, b) => b.score - a.score || a.dist - b.dist);
      return hits[0]?.at;
    });
    if (!hit) throw new Error('the chart shape to tap is covered');
    [x, y] = hit;
  } else if ('along' in spot) {
    // the last curve is the line itself; a spark's grey context line, drawn first, runs the whole length
    const line = await box.locator('.recharts-line-curve').last().boundingBox();
    if (!line) throw new Error('the chart draws no line to tap');
    x = line.x + line.width * spot.along;
    y = b.y + b.height / 2;
  } else {
    x = b.x + b.width * spot[0];
    y = b.y + b.height * spot[1];
  }
  return [x, y];
}

async function tapAt(page: Page, [x, y]: [number, number], waitMs: number) {
  await page.touchscreen.tap(x, y);
  await page.waitForTimeout(waitMs);
}

async function tap(page: Page, c: Locator, spot: Spot, waitMs: number, place: Place = 'center') {
  await tapAt(page, await where(c, spot, place), waitMs);
}

/**
 * The popover's box once its position has settled: it mounts, then floating-ui places it over a few frames,
 * so the first read can be where it is about to move from.
 */
async function settledBox(pop: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
  let prev: string | null = null;
  await expect
    .poll(async () => {
      const b = await pop.boundingBox();
      const now = JSON.stringify(b);
      const same = b !== null && now === prev;
      prev = now;
      return same;
    })
    .toBe(true);
  const b = await pop.boundingBox();
  if (!b) throw new Error('the popover has no box');
  return b;
}

/** The held point's popover is drawn, whole, inside the screen and clear of the tab bar and Sen's button. */
async function expectPopoverInsideScreen(page: Page) {
  const pop = popover(page);
  await expect(pop).toBeVisible();
  const p = await settledBox(pop);
  const region = await page.locator('.screen-region').boundingBox();
  const view = page.viewportSize();
  if (!region || !view) throw new Error('the screen region or the viewport has no box');

  // popover.tsx's bounds: the screen region, 16 px at the sides, 8 px at the top, and at the bottom 8 px
  // plus Sen's button and its 12 px gap, when the button is drawn
  const fab = page.locator('.fab');
  const fabBox = (await fab.count()) > 0 ? await fab.first().boundingBox() : null;
  const bottom = 8 + (fabBox ? fabBox.height + 12 : 0);

  expect(p.x, 'the popover starts inside the viewport, on the left').toBeGreaterThanOrEqual(-EDGE);
  expect(p.y, 'the popover starts inside the viewport, at the top').toBeGreaterThanOrEqual(-EDGE);
  expect(p.x + p.width, 'the popover ends inside the viewport, on the right').toBeLessThanOrEqual(view.width + EDGE);
  expect(p.y + p.height, 'the popover ends inside the viewport, at the bottom').toBeLessThanOrEqual(view.height + EDGE);

  expect(p.x, 'the popover is inside the screen region, 16 px from its left').toBeGreaterThanOrEqual(
    region.x + 16 - EDGE,
  );
  expect(p.x + p.width, 'the popover is inside the screen region, 16 px from its right').toBeLessThanOrEqual(
    region.x + region.width - 16 + EDGE,
  );
  expect(p.y, 'the popover is inside the screen region, 8 px from its top').toBeGreaterThanOrEqual(region.y + 8 - EDGE);
  expect(p.y + p.height, 'the popover is above the bottom bounds of the screen region').toBeLessThanOrEqual(
    region.y + region.height - bottom + EDGE,
  );

  // the tab bar and Sen's button are drawn on the tab screens only; the gallery draws neither (see the report)
  const tabs = page.getByRole('navigation', { name: 'Tabs' });
  if ((await tabs.count()) > 0) {
    const t = await tabs.boundingBox();
    if (!t) throw new Error('the tab bar has no box');
    expect(p.y + p.height, 'the popover is above the tab bar').toBeLessThanOrEqual(t.y);
  }
  if (fabBox) {
    const clear =
      p.x + p.width <= fabBox.x ||
      p.x >= fabBox.x + fabBox.width ||
      p.y + p.height <= fabBox.y ||
      p.y >= fabBox.y + fabBox.height;
    expect(clear, "the popover does not cover Sen's button").toBe(true);
  }

  // the popover is what a touch at its corners reaches. A rounded corner's arc lies inside the box, so each
  // corner is inset 2 px from the arc along the diagonal, not 2 px from the box's own corner.
  const hits = await page.evaluate(() => {
    const el = document.querySelector<HTMLElement>('[data-slot="chart-popover"]');
    if (!el) return [];
    const r = el.getBoundingClientRect();
    const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    const inset = 2 + radius * (1 - Math.SQRT1_2);
    const corners = [
      [r.left + inset, r.top + inset],
      [r.right - inset, r.top + inset],
      [r.left + inset, r.bottom - inset],
      [r.right - inset, r.bottom - inset],
    ];
    return corners.map(([x, y]) => {
      const hit = document.elementFromPoint(x, y);
      // the dev panel's handle (previews only, never in production) is a 48 px tap target in the left gutter,
      // and it reaches over a popover's left corner at a narrow width; it isn't the chart's to cover
      if (hit?.closest('[data-dev-handle]')) return true;
      return !!hit && el.contains(hit);
    });
  });
  expect(hits, 'each corner of the popover is the popover itself, not what is behind it').toEqual([
    true,
    true,
    true,
    true,
  ]);
}

/** A tap outside the chart, on the card's heading, lets the popover go. */
async function expectClosedByOutsideTap(page: Page, heading: Locator) {
  await heading.tap();
  await page.waitForTimeout(400);
  await expect(popover(page), 'a tap outside the chart closes the popover').toHaveCount(0);
}

/** A tap on the chart holds the point again, and Escape lets it go. */
async function expectClosedByEscape(page: Page, c: Locator, spot: Spot, place: Place) {
  await tap(page, c, spot, 400, place);
  await expect(popover(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  await expect(popover(page), 'Escape closes the popover').toHaveCount(0);
}

test('the gallery shows every chart example, once', async ({ page }) => {
  expect(examples.length, 'there are chart examples to check').toBeGreaterThan(0);
  await open(page, '/dev/gallery');
  const cards = page.locator('[data-chart-example]');
  await expect(cards).toHaveCount(examples.length);
  const shown = await cards.evaluateAll((els) => els.map((e) => e.getAttribute('data-chart-example') ?? ''));
  expect([...shown].sort()).toEqual(examples.map((e) => e.id).sort());
});

for (const vp of VIEWPORTS)
  test.describe(vp.name, () => {
    test.use({ viewport: { width: vp.width, height: vp.height }, hasTouch: true, isMobile: true });

    // a ring with no target draws only its track (D164): nothing to hold, so a tap on it opens nothing
    for (const ex of examples.filter((e) => NOTHING_TO_TAP.has(e.id)))
      test(`${ex.id}: draws only its track, and a tap on it holds nothing`, async ({ page }) => {
        await open(page, '/dev/gallery');
        const c = await settle(page, ex, 'center');
        const box = await c.boundingBox();
        if (!box) throw new Error('the chart is not on screen');
        await tapAt(page, [box.x + box.width / 2, box.y + box.height / 2], 400);
        await expect(popover(page)).toHaveCount(0);
        await expect(page.getByTestId('chart-opened')).toHaveText(IDLE);
      });

    for (const ex of examples.filter((e) => !NOTHING_TO_TAP.has(e.id))) {
      test(`${ex.id}: a tap on each point holds it inside the screen, and a tap outside or Escape lets it go`, async ({
        page,
      }) => {
        await open(page, '/dev/gallery');
        const c = await settle(page, ex, 'center');
        const heading = c.locator('[data-slot=card-title]');
        const spots = spotsOf(ex.kind);
        for (const [i, spot] of spots.taps.entries())
          await test.step(spots.names[i] ?? `tap ${i + 1}`, async () => {
            await tap(page, c, spot, 400);
            await expectPopoverInsideScreen(page);
            await expectClosedByOutsideTap(page, heading);
            await expectClosedByEscape(page, c, spot, 'center');
          });
      });

      test(`${ex.id}: a second tap on the held point opens what is behind it`, async ({ page }) => {
        await open(page, '/dev/gallery');
        const c = await settle(page, ex, 'center');
        const opened = page.getByTestId('chart-opened');
        await expect(opened).toHaveText(IDLE);
        const { middle } = spotsOf(ex.kind);
        // found once, before the first tap: the popover then covers part of the drawing
        const at = await where(c, middle);
        await tapAt(page, at, 600);
        await expect(popover(page)).toBeVisible();
        await tapAt(page, at, 400);
        await expect(opened, 'the second tap opens the point').toHaveText(/^Opened .+ \d+$/);
      });

      if (ex.kind === 'line')
        for (const block of ['start', 'end'] as const)
          test(`${ex.id}: the first and last points, with the card ${block === 'start' ? 'at the top' : 'at the bottom'} of the screen`, async ({
            page,
          }) => {
            await open(page, '/dev/gallery');
            const c = await settle(page, ex, block);
            const heading = c.locator('[data-slot=card-title]');
            const spots = spotsOf(ex.kind);
            for (const i of [0, 1]) {
              await tap(page, c, spots.taps[i]!, 400, block);
              await expectPopoverInsideScreen(page);
              await expectClosedByOutsideTap(page, heading);
            }
          });
    }
  });
