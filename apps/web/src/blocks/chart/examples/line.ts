import type { LineChart } from '../types';

const x = Array.from({ length: 12 }, (_, i) => `Day ${i + 1}`);
const thisCycle = [0, 1200, 1200, 4600, 4600, 9900, 12400, 12400, 15800, 19300, 21000, 24500];

/** A line against last cycle, a limit line, and a dashed estimate. */
export const examples: Record<string, LineChart> = {
  'against last cycle': {
    kind: 'line',
    title: 'Is this cycle running faster than last?',
    takeaway: 'RM245.00 spent by day 12, RM60.00 more than last cycle at this point.',
    unit: 'sen',
    x,
    xShort: x.map((d, i) => (i === 11 ? 'Today' : d)),
    xTicks: [0, 11],
    series: [
      { key: 'this', label: 'This cycle', role: 'accent', values: thisCycle },
      { key: 'last', label: 'Last cycle', role: 'context', values: thisCycle.map((v) => Math.round(v * 0.76)) },
    ],
    mark: 11,
  },
  'limit and estimate': {
    kind: 'line',
    title: 'Where is the month heading?',
    takeaway: 'At this pace you reach RM300.00 by day 12, under the RM350.00 limit.',
    unit: 'sen',
    x,
    xTicks: [0, 5, 11],
    series: [
      { key: 'fact', label: 'Spent', role: 'accent', values: thisCycle.map((v, i) => (i < 8 ? v : null)) },
      {
        key: 'est',
        label: 'Estimate',
        role: 'accent',
        estimate: true,
        values: thisCycle.map((v, i) => (i >= 7 ? v : null)),
      },
    ],
    reference: { value: 35000, label: 'Limit', dashed: true },
    stepped: true,
  },
};
