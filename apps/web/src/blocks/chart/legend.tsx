import { formatSen } from '@sen/core/money';

/** A legend: always there for two or more series; identity is never colour alone. Text stays in text colours. */
export function Legend({ items }: { items: { label: string; color: string; sen?: number; line?: boolean }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {items.map((it) => (
        <li key={it.label} className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={it.line ? 'h-0.5 w-3.5 rounded-full' : 'size-2.5 rounded-[3px]'}
            style={{ background: it.color }}
          />
          {it.label}
          {it.sen !== undefined ? <span className="num font-semibold text-foreground">{formatSen(it.sen)}</span> : null}
        </li>
      ))}
    </ul>
  );
}
