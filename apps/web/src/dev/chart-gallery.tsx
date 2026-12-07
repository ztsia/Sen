import { useState } from 'react';
import { Chart } from '@/blocks/chart/chart';
import { tableOf } from '@/blocks/chart/data';
import { ChartCard, ChartTable } from '@/blocks/charts';
import type { ChartDescription, PointRef } from '@/blocks/chart/types';

// Every chart kind from a description alone, in whatever look the gallery is in (B08, spec §9.8). A kind's
// examples are one file in blocks/chart/examples, found by glob, so a new kind adds a file and edits none.
const files = import.meta.glob<{ examples: Record<string, ChartDescription> }>('../blocks/chart/examples/*.ts', {
  eager: true,
});
const ALL = Object.entries(files)
  .sort(([a], [b]) => a.localeCompare(b))
  .flatMap(([path, m]) =>
    Object.entries(m.examples).map(([name, d]) => ({ id: `${path.split('/').pop()?.replace('.ts', '')}: ${name}`, d })),
  );

export function ChartKindsGallery() {
  const [opened, setOpened] = useState<PointRef | null>(null);
  return (
    <>
      <p className="text-sm text-muted-foreground" data-testid="chart-opened">
        {opened ? `Opened ${opened.series} ${opened.index}` : 'A second tap on a held point opens what is behind it.'}
      </p>
      {ALL.map(({ id, d }) => (
        <div key={id} data-chart-example={id}>
          <ChartCard question={d.title} takeaway={d.takeaway} table={<ChartTable {...tableOf(d)} />}>
            <Chart description={d} table={false} onOpen={setOpened} />
          </ChartCard>
        </div>
      ))}
    </>
  );
}
