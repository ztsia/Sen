import type { RankedBarChart } from '../types';

/** Ranked bars: a tick where each category's typical level is, and rows past `top` counted as *and N more*. */
export const examples: Record<string, RankedBarChart> = {
  'against typical': {
    kind: 'rankedBar',
    title: 'Which categories are above their typical level this cycle?',
    takeaway: 'Three of six categories are above typical; dining out is RM155.00 over.',
    unit: 'sen',
    legend: 'none',
    rows: [
      { key: 'dining', label: 'Dining out', value: 46500, typical: 31000 },
      { key: 'groceries', label: 'Groceries', value: 38200, typical: 42000 },
      { key: 'transport', label: 'Transport', value: 21000, typical: 18000 },
      { key: 'shopping', label: 'Shopping', value: 15600, typical: 20000 },
      { key: 'bills', label: 'Bills and utilities', value: 12850, typical: 14000 },
      { key: 'subscriptions', label: 'Subscriptions', value: 4590, typical: 4500 },
    ],
    top: 5,
  },
  'three rows, no typical': {
    kind: 'rankedBar',
    title: 'Where did this cycle’s money go?',
    takeaway: 'Groceries is the largest, at RM382.00, RM172.00 more than transport.',
    unit: 'sen',
    legend: 'none',
    rows: [
      { key: 'groceries', label: 'Groceries', value: 38200 },
      { key: 'transport', label: 'Transport', value: 21000 },
      { key: 'bills', label: 'Bills and utilities', value: 12850 },
    ],
  },
};
