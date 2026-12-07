import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { ChartDescription } from './types';

/** The switch that changes the range; lazy, so a chart without one doesn't carry Radix's toggle group. */
export default function RangeSwitch({
  ranges,
  onRange,
}: {
  ranges: NonNullable<ChartDescription['ranges']>;
  onRange?: (key: string) => void;
}) {
  return (
    <ToggleGroup
      type="single"
      size="sm"
      value={ranges.value}
      onValueChange={(v) => v && onRange?.(v)}
      aria-label="Range"
      className="self-start"
    >
      {ranges.options.map((o) => (
        <ToggleGroupItem key={o.key} value={o.key}>
          {o.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
