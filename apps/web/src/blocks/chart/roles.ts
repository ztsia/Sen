// Colour by role, never by name at a call site (patterns.md §4, D152). A role is a token the looks
// supply; a chart says "accent" or "s2" and never writes a hue. No Recharts here, so the shell can use it.

/**
 * How many separate-series colours hold. B08 tried six (D152) and a fourth hue passes no look pair set
 * (patterns.md §4, *The palette*), so it is three. `foldParts` and every kind read this one constant: if
 * the owner widens the palette it changes here and in `palette.mjs`, nowhere else.
 */
export const SERIES_SLOTS = 3;

export type SeriesRole = 's1' | 's2' | 's3';
export type SeqRole = 'seq1' | 'seq2' | 'seq3' | 'seq4' | 'seq5';
/** `accent` the thing in focus, `context` the grey around it, `s1`–`s3` separate series, `warning` a budget at risk. */
export type Role = 'accent' | 'context' | 'warning' | SeriesRole | SeqRole;

const VAR: Record<Role, string> = {
  accent: 'var(--chart-accent)',
  context: 'var(--chart-context)',
  warning: 'var(--money-warning)',
  s1: 'var(--chart-1)',
  s2: 'var(--chart-2)',
  s3: 'var(--chart-3)',
  seq1: 'var(--chart-seq-1)',
  seq2: 'var(--chart-seq-2)',
  seq3: 'var(--chart-seq-3)',
  seq4: 'var(--chart-seq-4)',
  seq5: 'var(--chart-seq-5)',
};

/** A role's CSS colour. */
export const roleColor = (r: Role): string => VAR[r];

/** The role of the nth separate series (0-based); beyond the slots a series is `context`, i.e. folded into *Other*. */
export const seriesRole = (i: number): Role => (i < SERIES_SLOTS ? (`s${i + 1}` as SeriesRole) : 'context');
