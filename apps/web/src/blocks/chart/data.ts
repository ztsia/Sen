// What the shell needs from a description without drawing it: how a value reads, what a tap shows, the
// table behind the chart, the legend and the box's height. Pure and small, so none of it joins the lazy chunk.
import { addDays, weekday } from '@sen/core/cycles';
import { formatSen, percent } from '@sen/core/money';
import { roleColor, seriesRole, type Role } from './roles';
import type { ChartDescription, PointRef, Unit } from './types';

/** `sen` is integer sen, `count` a plain number, `percent` a share from 0 to 1. */
export function formatValue(unit: Unit, v: number): string {
  if (unit === 'sen') return formatSen(v);
  if (unit === 'percent') return `${percent(v)}%`;
  return String(v);
}

// Dates for the calendar: the names are fixed here, so a label never depends on the device's locale.
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS: Record<string, string> = {
  '01': 'Jan',
  '02': 'Feb',
  '03': 'Mar',
  '04': 'Apr',
  '05': 'May',
  '06': 'Jun',
  '07': 'Jul',
  '08': 'Aug',
  '09': 'Sep',
  '10': 'Oct',
  '11': 'Nov',
  '12': 'Dec',
};

/** The blank cells before a day in a Monday-first grid: 0 for a Monday, 6 for a Sunday. */
export const weekdayOffset = (day: string): number => weekday(day) - 1;

/** A KL day's day of the month, without its leading zero: `2026-12-05` is `5`. */
export const dayOfMonth = (day: string): string => day.slice(8, 10).replace(/^0/, '');

/** A KL day as `5 Dec`, or `Sat 5 Dec` with its weekday (`withWeekday`). */
export function dateLabel(day: string, withWeekday = false): string {
  const date = `${dayOfMonth(day)} ${MONTHS[day.slice(5, 7)] ?? ''}`;
  return withWeekday ? `${WEEKDAYS[weekday(day) - 1] ?? ''} ${date}` : date;
}

/** A tap on the whole column of an x-indexed chart, rather than on one series of it. */
export const COLUMN = '*';

export interface PointRow {
  key: string;
  label: string;
  role?: Role;
  value: string;
}
export interface PointView {
  title: string;
  rows: PointRow[];
}

/** What a held point says: its label, and each figure through `formatValue`. Hidden series stay out. */
export function pointView(
  d: ChartDescription,
  ref: PointRef,
  hidden: ReadonlySet<string> = new Set(),
): PointView | null {
  switch (d.kind) {
    case 'line':
    case 'area':
    case 'bar':
    case 'stackedBar':
    case 'barLine': {
      const title = d.x[ref.index];
      if (title === undefined) return null;
      const visible = d.series.filter((s) => !hidden.has(s.key));
      const inColumn = visible.filter((s) => ref.series === COLUMN || s.key === ref.series);
      // a chart of shares reads each figure as its share of the column's total, not as an amount
      const share = (d.kind === 'area' && d.stack === 'share') || (d.kind === 'stackedBar' && d.share);
      const total = visible.reduce((n, s) => n + (s.values[ref.index] ?? 0), 0);
      const rows = inColumn.flatMap((s) => {
        const v = s.values[ref.index];
        const u = d.kind === 'barLine' && s.key === d.line && d.lineUnit ? d.lineUnit : d.unit;
        if (v == null) return [];
        return [
          {
            key: s.key,
            label: s.label,
            role: s.role,
            value: share ? formatValue('percent', total > 0 ? v / total : 0) : formatValue(u, v),
          },
        ];
      });
      return { title, rows };
    }
    case 'rankedBar': {
      const r = d.rows.find((x) => x.key === ref.series);
      if (!r) return null;
      const rows: PointRow[] = [{ key: r.key, label: 'This cycle', value: formatValue(d.unit, r.value) }];
      if (r.typical !== undefined)
        rows.push({ key: 'typical', label: 'Typical', value: formatValue(d.unit, r.typical) });
      return { title: r.label, rows };
    }
    case 'donut':
    case 'treemap': {
      const list = d.kind === 'donut' ? d.parts : d.nodes;
      const p = list.find((x) => x.key === ref.series);
      return p
        ? { title: p.label, rows: [{ key: p.key, label: p.label, role: p.role, value: formatValue(d.unit, p.value) }] }
        : null;
    }
    case 'ring': {
      const r = d.rings.find((x) => x.key === ref.series);
      if (!r) return null;
      const rows: PointRow[] = [{ key: r.key, label: r.label, role: r.role, value: formatValue(d.unit, r.value) }];
      if (r.target > 0) rows.push({ key: 'target', label: 'Target', value: formatValue(d.unit, r.target) });
      return { title: r.label, rows };
    }
    case 'waterfall': {
      const s = d.steps.find((x) => x.key === ref.series);
      return s
        ? {
            title: s.label,
            rows: [{ key: s.key, label: s.type === 'total' ? 'Total' : 'Change', value: formatValue(d.unit, s.value) }],
          }
        : null;
    }
    case 'flow': {
      const n = d.nodes.find((x) => x.key === ref.series);
      if (!n) return null;
      const rows = d.links
        .filter((l) => l.from === n.key || l.to === n.key)
        .map((l) => {
          const other = d.nodes.find((x) => x.key === (l.from === n.key ? l.to : l.from))?.label ?? '';
          return {
            key: `${l.from}>${l.to}`,
            label: l.from === n.key ? `to ${other}` : `from ${other}`,
            value: formatValue(d.unit, l.value),
          };
        });
      return { title: n.label, rows };
    }
    case 'calendar': {
      const v = d.days[ref.index];
      return {
        title: d.start ? dateLabel(addDays(d.start, ref.index), true) : `Day ${ref.index + 1}`,
        rows: [{ key: 'day', label: 'Spent', value: v === undefined ? 'Not yet' : formatValue(d.unit, v) }],
      };
    }
    case 'spark': {
      const p = d.points[ref.index];
      return p ? { title: p.label, rows: [{ key: 'v', label: 'Value', value: formatValue(d.unit, p.value) }] } : null;
    }
  }
}

/** The values behind a chart, as a table a screen reader can read (spec §9.8: the chart is never the only way in). */
export function tableOf(d: ChartDescription): { caption: string; head: string[]; rows: (string | number)[][] } {
  const caption = d.title;
  switch (d.kind) {
    case 'line':
    case 'area':
    case 'bar':
    case 'stackedBar':
    case 'barLine':
      return {
        caption,
        head: ['', ...d.series.map((s) => s.label)],
        rows: d.x.map((x, i) => [
          x,
          ...d.series.map((s) => (s.values[i] == null ? '' : formatValue(d.unit, s.values[i]!))),
        ]),
      };
    case 'rankedBar':
      return {
        caption,
        head: ['', 'This cycle', 'Typical'],
        rows: d.rows.map((r) => [
          r.label,
          formatValue(d.unit, r.value),
          r.typical === undefined ? '' : formatValue(d.unit, r.typical),
        ]),
      };
    case 'donut':
      return { caption, head: ['', 'Amount'], rows: d.parts.map((p) => [p.label, formatValue(d.unit, p.value)]) };
    case 'treemap':
      return { caption, head: ['', 'Amount'], rows: d.nodes.map((p) => [p.label, formatValue(d.unit, p.value)]) };
    case 'ring':
      return {
        caption,
        head: ['', 'Value', 'Target'],
        rows: d.rings.map((r) => [
          r.label,
          formatValue(d.unit, r.value),
          r.target > 0 ? formatValue(d.unit, r.target) : '',
        ]),
      };
    case 'waterfall':
      return { caption, head: ['', 'Amount'], rows: d.steps.map((s) => [s.label, formatValue(d.unit, s.value)]) };
    case 'flow':
      return {
        caption,
        head: ['From', 'To', 'Amount'],
        rows: d.links.map((l) => [
          d.nodes.find((n) => n.key === l.from)?.label ?? l.from,
          d.nodes.find((n) => n.key === l.to)?.label ?? l.to,
          formatValue(d.unit, l.value),
        ]),
      };
    case 'calendar':
      return {
        caption,
        head: ['Day', 'Spent'],
        rows: d.days.map((v, i) => [i + 1, v === undefined ? '' : formatValue(d.unit, v)]),
      };
    case 'spark':
      return { caption, head: ['', 'Value'], rows: d.points.map((p) => [p.label, formatValue(d.unit, p.value)]) };
  }
}

export interface LegendEntry {
  key: string;
  label: string;
  color: string;
  line?: boolean;
  /** The series' total, already read in words (`amounts` legends). */
  total?: string;
}
/** A legend for two or more series (patterns §4: identity is never colour alone); none for one. */
export function legendOf(d: ChartDescription): LegendEntry[] {
  if (d.legend === 'none') return [];
  const amounts = d.legend === 'amounts';
  if (d.kind === 'line' || d.kind === 'area' || d.kind === 'bar' || d.kind === 'stackedBar' || d.kind === 'barLine') {
    if (d.series.length < 2 && !amounts) return [];
    return d.series.map((s) => ({
      key: s.key,
      label: s.label,
      color: roleColor(s.role),
      line: d.kind === 'line',
      total: amounts
        ? formatValue(
            d.unit,
            s.values.reduce<number>((n, v) => n + (v ?? 0), 0),
          )
        : undefined,
    }));
  }
  if (d.kind === 'donut') {
    return d.parts.map((p, i) => ({
      key: p.key,
      label: p.label,
      color: roleColor(p.role ?? seriesRole(i)),
      total: amounts ? formatValue(d.unit, p.value) : undefined,
    }));
  }
  if (d.kind === 'ring' && d.rings.length > 1) {
    return d.rings.map((r, i) => ({
      key: r.key,
      label: r.label,
      color: roleColor(r.role ?? seriesRole(i)),
      total: amounts ? formatValue(d.unit, r.value) : undefined,
    }));
  }
  return [];
}

/** The box's height, fixed before the chunk arrives so nothing jumps; null where the kind sizes itself. */
export function heightOf(d: ChartDescription): number | null {
  switch (d.kind) {
    case 'line':
    case 'area':
      return 144;
    case 'bar':
    case 'barLine':
      return 160;
    case 'stackedBar':
      return d.row ? 48 : 160;
    case 'rankedBar':
      return Math.min(d.rows.length, (d.top ?? d.rows.length) + 1) * 34 + 8;
    case 'donut':
    case 'treemap':
    case 'waterfall':
      return 176;
    case 'flow':
      return 208;
    case 'ring':
      return d.size ?? (d.rings.length > 1 ? 160 : 96);
    case 'spark':
      return 48;
    case 'calendar':
      return null;
  }
}
