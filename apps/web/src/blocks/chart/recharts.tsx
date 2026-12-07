import { useEffect, type ComponentType } from 'react';
import type { ChartKind, KindProps } from './types';

// The lazy chunk's entry. Every file in ./kinds exports `kind` and `Render`; a new kind is a new file and
// nothing here changes. This is the only place the kinds, and so Recharts, are imported.
const modules = import.meta.glob<{ kind: ChartKind; Render: ComponentType<KindProps> }>('./kinds/*.tsx', {
  eager: true,
});
const byKind = new Map(Object.values(modules).map((m) => [m.kind, m.Render]));

export default function Kinds(props: KindProps & { onReady: () => void }) {
  const { onReady, ...rest } = props;
  const Render = byKind.get(rest.description.kind);
  useEffect(() => {
    if (Render) onReady();
  }, [Render, onReady]);
  return Render ? <Render {...rest} /> : null;
}
