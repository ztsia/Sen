// A chart is described as data and one component draws it (spec §9.8, D151, D152). The description is
// plain, serialisable data, so Sen's chat can write one (B27's `show_chart`) as a screen does. Nothing
// here imports Recharts or zod: the shell and the screens use these types and stay out of the lazy chunk.
import type { Role } from './roles';

/** How a value reads: integer sen as RM1,284.50, a plain count, or a share. Money is never a float. */
export type Unit = 'sen' | 'count' | 'percent';

/** A point a tap can hold, and a second tap can open (the payments behind it). */
export interface PointRef {
  /** The series (or part, row, node) key. */
  series: string;
  /** Its place in that series; 0 for a part. */
  index: number;
}

export interface Series {
  key: string;
  label: string;
  role: Role;
  /** One value for each `x`; null where there's none (a day still to come). */
  values: (number | null)[];
  /** An estimate is drawn dashed, apart from the fact it continues (patterns §4). */
  estimate?: boolean;
}

export interface ReferenceMark {
  value: number;
  /** Named on the line: *Income*, *Typical*, *Limit*. */
  label: string;
  dashed?: boolean;
}

interface Base {
  /** The question it answers. */
  title: string;
  /** The answer in words, computed by code, exact to the sen. */
  takeaway: string;
  /** Where its data comes from, and a note such as *Estimated from your last three cycles*. */
  note?: string;
  unit: Unit;
  /** The legend: `auto` for two or more series, `amounts` with each series' total beside its name (fixed costs · spent · left), `none`. */
  legend?: 'auto' | 'amounts' | 'none';
  /** The switch that changes the range (a cycle, three months, a year); the caller supplies each range's data. */
  ranges?: { options: { key: string; label: string }[]; value: string };
}

interface Cartesian extends Base {
  /** The x labels, in order. */
  x: string[];
  /** What the axis shows when a label is long (`Oct` for `October`); same length as `x`. */
  xShort?: string[];
  series: Series[];
  /** Which x labels the axis shows; default the first, the last, and a few between. */
  xTicks?: number[];
}

export interface LineChart extends Cartesian {
  kind: 'line';
  /** A limit or an income line. */
  reference?: ReferenceMark;
  stepped?: boolean;
  /** A ring marker on this x index in the first series (*Today*). */
  mark?: number;
}
export interface AreaChart extends Cartesian {
  kind: 'area';
  stack: 'none' | 'stacked' | 'share';
}
export interface BarChart extends Cartesian {
  kind: 'bar';
  /** The x index drawn in `accent`; the rest `context` (the latest cycle). */
  highlight?: number;
  reference?: ReferenceMark;
  /** A negative value takes this role (money out below a baseline); default `warning` is never used. */
  negativeRole?: Role;
  valueLabels?: boolean;
}
export interface StackedBarChart extends Cartesian {
  kind: 'stackedBar';
  /** Amounts, or each bar's parts as shares of 100%. */
  share?: boolean;
  /** One bar drawn across (fixed costs · spent · left) rather than one for each x. */
  row?: boolean;
}
export interface BarLineChart extends Cartesian {
  kind: 'barLine';
  /** The series key drawn as the line; the others are bars. A second axis only when its unit differs. */
  line: string;
  lineUnit?: Unit;
}
export interface RankedBarChart extends Base {
  kind: 'rankedBar';
  rows: { key: string; label: string; value: number; /** a typical level, drawn as a tick */ typical?: number }[];
  /** Show this many, then *and N more*. */
  top?: number;
  /** A row above its typical level takes `accent`, the rest `context`. */
}
export interface DonutChart extends Base {
  kind: 'donut';
  parts: { key: string; label: string; value: number; role?: Role }[];
  /** The total in the middle, and one part pulled out. */
  center?: { label: string; value: number };
  highlight?: string;
}
export interface RingChart extends Base {
  kind: 'ring';
  /** One, or several with a total. `target` 0 means no target (a plain share). */
  rings: { key: string; label: string; value: number; target: number; role?: Role }[];
  total?: boolean;
  /** The chart's height and width in px; default 96 for one ring, 160 for several. */
  size?: number;
}
export interface TreemapChart extends Base {
  kind: 'treemap';
  nodes: { key: string; label: string; value: number; role?: Role }[];
}
export interface WaterfallChart extends Base {
  kind: 'waterfall';
  /** A `total` step is a bar from zero; a `delta` floats on the running total. */
  steps: { key: string; label: string; value: number; type: 'total' | 'delta' }[];
}
export interface FlowChart extends Base {
  kind: 'flow';
  nodes: { key: string; label: string }[];
  links: { from: string; to: string; value: number }[];
}
export interface CalendarChart extends Base {
  kind: 'calendar';
  /** A month or a cycle: one value for each day; undefined for a day still to come. */
  days: (number | undefined)[];
  /** The first day's date (a KL day, YYYY-MM-DD); with it the grid is Monday-first with day letters. */
  start?: string;
  label: string;
  /** Streaks of days at or below this are marked. */
  streakBelow?: number;
}
export interface SparkChart extends Base {
  kind: 'spark';
  points: { label: string; value: number }[];
  /** A second line (*last cycle*) behind the first, drawn across the whole length. */
  context?: number[];
  /** The whole cycle on one axis, so where the line stops is today. */
  length?: number;
}

export type ChartDescription =
  | LineChart
  | AreaChart
  | BarChart
  | StackedBarChart
  | BarLineChart
  | RankedBarChart
  | DonutChart
  | RingChart
  | TreemapChart
  | WaterfallChart
  | FlowChart
  | CalendarChart
  | SparkChart;

export type ChartKind = ChartDescription['kind'];
/** What a kind's `Render` receives from the shell. */
export interface KindProps<D extends ChartDescription = ChartDescription> {
  description: D;
  /** Series keys the legend has hidden. */
  hidden: ReadonlySet<string>;
  /** The point held now, if any; a kind marks it. */
  held: PointRef | null;
  /** A tap on a point: the kind calls this with the point and the pointer's event, and draws nothing else for a tap. */
  onPoint: (ref: PointRef, at: { clientX: number; clientY: number }) => void;
}
