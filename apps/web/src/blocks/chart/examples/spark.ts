import type { SparkChart } from '../types';

const thisCycle = [0, 1200, 1200, 4600, 4600, 9900, 12400, 12400, 15800, 19300, 21000, 24500];
const lastCycle = [
  0, 800, 1500, 2600, 3900, 6100, 8800, 10200, 12600, 14900, 16800, 18620, 19500, 20100, 21000, 22300, 23600, 24900,
  26000, 27200, 28500, 29700, 30900, 31800, 32600, 33800, 34900, 36000, 37100, 38100,
];

/** A figure over time: a line with no axis, its end marked; the examples show the context line and the cycle's length. */
export const examples: Record<string, SparkChart> = {
  'pace against last cycle': {
    kind: 'spark',
    title: 'Spending pace this cycle against last',
    takeaway: 'RM245.00 spent by day 12, RM58.80 more than last cycle at this point.',
    unit: 'sen',
    points: thisCycle.map((value, i) => ({ label: `Day ${i + 1}`, value })),
    context: lastCycle,
    length: 30,
  },
  'average meal by cycle': {
    kind: 'spark',
    title: 'Average meal by cycle',
    takeaway: 'From RM23.50 in Cycle 1 to RM30.10 in Cycle 8.',
    unit: 'sen',
    points: [2350, 2480, 2210, 2690, 2540, 2870, 2760, 3010].map((value, i) => ({ label: `Cycle ${i + 1}`, value })),
  },
};
