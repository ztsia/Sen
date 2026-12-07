// Warms the charts' two lazy pieces: the kinds (Recharts), the held-point popover and the range switch (Radix). Imports
// nothing statically, so main.tsx can call it without pulling either into the first screen's code.
export const loadCharts = () => Promise.all([import('./recharts'), import('./popover'), import('./range')]);
