import { SERIES_SLOTS } from './roles';

export interface Part {
  key: string;
  label: string;
  sen: number;
}
/**
 * At most `SERIES_SLOTS` series (patterns.md §4): the first three in the chart's own order keep their slots,
 * and anything after them folds into Other, which takes the context grey. Never ranked by size, so a
 * part keeps its colour when the numbers change.
 */
export function foldParts(parts: Part[], max = SERIES_SLOTS): (Part & { color: string })[] {
  const kept = parts.slice(0, max).map((p, i) => ({ ...p, color: `var(--chart-${i + 1})` }));
  const rest = parts.slice(max);
  if (!rest.length) return kept;
  return [
    ...kept,
    { key: 'other', label: 'Other', sen: rest.reduce((a, p) => a + p.sen, 0), color: 'var(--chart-context)' },
  ];
}
