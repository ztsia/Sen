import type { StackedBarChart } from '../types';

/** The parts of one total drawn across, the parts of each month in columns, and each month as its shares. */
export const examples: Record<string, StackedBarChart> = {
  'parts of this month': {
    kind: 'stackedBar',
    title: 'How is this month’s income spoken for?',
    takeaway: 'RM1,247.50 is left to spend, after RM1,800.00 of fixed costs and RM952.50 spent.',
    unit: 'sen',
    row: true,
    legend: 'amounts',
    x: ['This month'],
    series: [
      { key: 'fixed', label: 'Fixed costs', role: 's1', values: [180000] },
      { key: 'spent', label: 'Spent', role: 's2', values: [95250] },
      { key: 'left', label: 'Left', role: 's3', values: [124750] },
    ],
  },
  'food by month': {
    kind: 'stackedBar',
    title: 'What did food cost each month?',
    takeaway: 'Groceries beat eating out in every month.',
    unit: 'sen',
    x: ['Jan', 'Feb', 'Mar', 'Apr'],
    series: [
      { key: 'out', label: 'Eating out', role: 's1', values: [42000, 38500, 51200, 46000] },
      { key: 'groceries', label: 'Groceries', role: 's2', values: [61000, 58800, 64500, 59200] },
    ],
  },
  'shares of each month': {
    kind: 'stackedBar',
    title: 'What share of each month went where?',
    takeaway: 'Groceries were the biggest share of each month.',
    unit: 'sen',
    share: true,
    x: ['Jan', 'Feb', 'Mar'],
    series: [
      { key: 'out', label: 'Eating out', role: 's1', values: [42000, 38500, 51200] },
      { key: 'groceries', label: 'Groceries', role: 's2', values: [61000, 58800, 64500] },
      { key: 'transport', label: 'Transport', role: 's3', values: [27000, 24000, 29000] },
    ],
  },
};
