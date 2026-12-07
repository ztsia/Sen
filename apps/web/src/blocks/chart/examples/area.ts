import type { AreaChart } from '../types';

const x = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
const food = [84500, 91200, 78300, 96000, 102500, 88750];
const transport = [32000, 30500, 33200, 29800, 31000, 30250];
const shopping = [41000, 18500, 56200, 22400, 47800, 19900];

const series = [
  { key: 'food', label: 'Food', role: 'accent' as const, values: food },
  { key: 'transport', label: 'Transport', role: 's2' as const, values: transport },
  { key: 'shopping', label: 'Shopping', role: 's3' as const, values: shopping },
];

/** Three categories over six months: overlaid, stacked, and shared out to 100%. */
export const examples: Record<string, AreaChart> = {
  overlaid: {
    kind: 'area',
    title: 'How does each category move month by month?',
    takeaway: 'Food was the largest category in every month: RM5,412.50 over the six.',
    unit: 'sen',
    stack: 'none',
    x,
    xTicks: [0, 2, 5],
    series,
  },
  stacked: {
    kind: 'area',
    title: 'How much did we spend each month?',
    takeaway: 'Spending peaked at RM1,813.00 in October; November was the lowest at RM1,389.00.',
    unit: 'sen',
    stack: 'stacked',
    x,
    xTicks: [0, 2, 5],
    series,
  },
  share: {
    kind: 'area',
    title: 'How is spending shared out each month?',
    takeaway: 'Food was the largest share every month, between 47% and 65% of the spending.',
    unit: 'sen',
    stack: 'share',
    x,
    xTicks: [0, 2, 5],
    series,
  },
};
