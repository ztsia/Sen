import type { BarLineChart } from '../types';

const x = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
const spent = [157500, 140200, 167700, 148200, 181300, 138900];

/** Bars of spending with a line on the same axis, and with a line of payment counts on its own axis. */
export const examples: Record<string, BarLineChart> = {
  'against a budget': {
    kind: 'barLine',
    title: 'Which months went over budget?',
    takeaway: 'Spending went over the RM1,500.00 budget in June, August and October.',
    unit: 'sen',
    x,
    xTicks: [0, 5],
    series: [
      { key: 'spent', label: 'Spent', role: 's1', values: spent },
      { key: 'budget', label: 'Budget', role: 'context', values: x.map(() => 150000) },
    ],
    line: 'budget',
  },
  'money and payments': {
    kind: 'barLine',
    title: 'How many payments made up each month?',
    takeaway: 'October had the most payments, 14, and the biggest spend, RM1,813.00.',
    unit: 'sen',
    lineUnit: 'count',
    x,
    xTicks: [0, 5],
    series: [
      { key: 'spent', label: 'Spent', role: 's1', values: spent },
      { key: 'payments', label: 'Payments', role: 'accent', values: [11, 9, 13, 10, 14, 8] },
    ],
    line: 'payments',
  },
};
