// The ranked bars kind (B08, U4): one row per category, a bar for its amount, and a tick where its typical
// level is, so an over-spend reads at a glance. Rows keep the order the caller gave (the caller ranks them);
// `top` shows the first few and says how many more there are. Colour by role only, nothing animated, a tap on
// a row reports that row, a held row is outlined. The popover, table and box are the shell's.
import { Bar, BarChart, XAxis, YAxis } from 'recharts';
import { ChartContainer, type ChartConfig } from '@/components/ui/chart';
import { formatValue } from '../data';
import { roleColor } from '../roles';
import type { KindProps, RankedBarChart } from '../types';

export const kind = 'rankedBar' as const;

// One row is 34 px (patterns §4, B08 sizes); a bar is 18 px thick in its row. The label column is about 30%
// of a phone's card, and the amount sits in its own column at the row's right end.
const ROW = 34;
const BAR = 18;
const LABEL_W = 96;
const AMOUNT_W = 80;
// A label is cut to what the column holds at 12 px (about 7 px a character, the wide end), then ends in an ellipsis.
const MAX_CHARS = Math.floor((LABEL_W - 8) / 7);

type Row = RankedBarChart['rows'][number];
type Datum = Row & { fill: string };

export function Render({ description: d, held, onPoint }: KindProps) {
  if (d.kind !== 'rankedBar') return null;
  const shown = d.rows.slice(0, d.top ?? d.rows.length);
  const more = d.rows.length - shown.length;
  // one config entry for each colour the bars take: read in the chart as var(--color-<key>)
  const config: ChartConfig = {
    accent: { label: 'Above typical', color: roleColor('accent') },
    context: { label: 'Not above typical', color: roleColor('context') },
  };
  const data: Datum[] = shown.map((r) => ({
    ...r,
    fill: r.typical !== undefined && r.value > r.typical ? 'var(--color-accent)' : 'var(--color-context)',
  }));
  // one scale for the bars and the ticks: the largest of a shown bar or its typical level reaches the plot's right edge
  const max = Math.max(1, ...shown.flatMap((r) => [r.value, r.typical ?? 0]));
  const plotH = shown.length * ROW + 8;

  return (
    <div className="flex size-full flex-col">
      <ChartContainer
        config={config}
        className="aspect-auto w-full"
        style={{ height: plotH }}
        initialDimension={{ width: 320, height: plotH }}
      >
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: AMOUNT_W, bottom: 4, left: 0 }}
          barSize={BAR}
          accessibilityLayer
        >
          <XAxis type="number" hide domain={[0, max]} />
          <YAxis
            type="category"
            dataKey="label"
            width={LABEL_W}
            interval={0}
            tickLine={false}
            axisLine={false}
            tick={(t: { x?: number | string; y?: number | string; payload?: { value?: unknown } }) => {
              const label = String(t.payload?.value ?? '');
              const short = label.length > MAX_CHARS ? `${label.slice(0, MAX_CHARS - 1)}…` : label;
              return (
                <text x={t.x} y={t.y} dy="0.35em" textAnchor="end" fontSize={12} fill="var(--foreground)">
                  <title>{label}</title>
                  {short}
                </text>
              );
            }}
          />
          <Bar
            dataKey="value"
            isAnimationActive={false}
            background={{ fill: 'transparent' }}
            onClick={(_row, i, e) => {
              const r = shown[i];
              if (r) onPoint({ series: r.key, index: 0 }, e);
            }}
            shape={(p: {
              x?: number;
              y?: number;
              width?: number;
              height?: number;
              background?: { x: number | null; y: number | null; width: number; height: number };
              payload?: Datum;
            }) => {
              const { x = 0, y = 0, width = 0, height = 0, background, payload } = p;
              if (!payload || !background) return <g />;
              const bandX = background.x ?? 0;
              const bandW = background.width;
              // the row's band, centred on the bar: the whole row is the tap target and the held outline
              const bandY = y + height / 2 - ROW / 2;
              const isHeld = held?.series === payload.key;
              const w = Math.max(0, width);
              const r = Math.max(0, Math.min(4, w, height / 2));
              const tx = bandX + (payload.typical !== undefined ? (payload.typical / max) * bandW : 0);
              const endX = bandX + bandW + AMOUNT_W;
              return (
                <g>
                  <rect x={bandX} y={bandY} width={bandW} height={ROW} fill="transparent" />
                  <path
                    d={`M${x} ${y}h${w - r}a${r} ${r} 0 0 1 ${r} ${r}v${height - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - r)}z`}
                    fill={payload.fill}
                  />
                  {payload.typical !== undefined ? (
                    <>
                      <line x1={tx} x2={tx} y1={y - 3} y2={y + height + 3} stroke="var(--card)" strokeWidth={6} />
                      <line x1={tx} x2={tx} y1={y - 3} y2={y + height + 3} stroke="var(--foreground)" strokeWidth={2} />
                    </>
                  ) : null}
                  <text
                    x={endX}
                    y={y + height / 2}
                    dy="0.35em"
                    textAnchor="end"
                    fontSize={12}
                    fill="var(--muted-foreground)"
                    className="num"
                  >
                    {formatValue(d.unit, payload.value)}
                  </text>
                  {isHeld ? (
                    <rect
                      x={bandX + 1}
                      y={bandY + 1}
                      width={Math.max(0, bandW - 2)}
                      height={ROW - 2}
                      rx={4}
                      fill="none"
                      stroke="var(--foreground)"
                      strokeWidth={2}
                    />
                  ) : null}
                </g>
              );
            }}
          />
        </BarChart>
      </ChartContainer>
      {more > 0 ? (
        <p className="text-xs text-muted-foreground" style={{ height: ROW, lineHeight: `${ROW}px` }}>
          {`and ${more} more`}
        </p>
      ) : null}
    </div>
  );
}
