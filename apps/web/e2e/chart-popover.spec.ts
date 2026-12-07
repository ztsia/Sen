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

// floating-ui places the popover on device pixels, so its edge can sit a fraction of a pixel past the line
// the padding asks for (seen at 374.19 px against 374). A pixel either way isn't a cut-off.
const EDGE = 1;

/** Kinds with no point to tap at the middle of the drawing: a tap goes a quarter and three quarters across. */
const NO_CLEAR_POINTS = new Set(['donut', 'ring', 'treemap', 'flow']);

/** A tap, as a fraction of the chart box's width and height. */
type Spot = readonly [number, number];

function spotsOf(kind: string): { names: string[]; taps: Spot[]; middle: Spot } {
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
    names: ['the first point', 'the last point', 'the middle column, upper part', 'the middle column, lower part'],
    taps: [
      [0.06, 0.5],
      [0.94, 0.5],
      [0.5, 0.3],
      [0.5, 0.7],
    ],
    middle: [0.5, 0.5],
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
async function tap(page: Page, c: Locator, [fx, fy]: Spot, waitMs: number, place: Place = 'center') {
  await c.evaluate((el, b) => el.scrollIntoView({ block: b }), place);
  const b = await c.locator('[data-slot=chart-box]').boundingBox();
  if (!b) throw new Error('the chart box has no size on screen');
  await page.touchscreen.tap(b.x + b.width * fx, b.y + b.height * fy);
  await page.waitForTimeout(waitMs);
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

    for (const ex of examples) {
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
        await tap(page, c, middle, 600);
        await expect(popover(page)).toBeVisible();
        await tap(page, c, middle, 400);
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
