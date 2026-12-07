import type { DonutChart } from '../types';

/** Parts of a whole: with the total in the middle and one part pulled out, and bare, as two parts. */
export const examples: Record<string, DonutChart> = {
  'with total and highlight': {
    kind: 'donut',
    title: 'Where did the six months go?',
    takeaway: 'Food took RM5,412.50 of the RM9,338.00 spent, more than half.',
    unit: 'sen',
    parts: [
      { key: 'food', label: 'Food', value: 541250, role: 'accent' },
      { key: 'transport', label: 'Transport', value: 186750, role: 's2' },
      { key: 'shopping', label: 'Shopping', value: 205800, role: 's3' },
    ],
    center: { label: 'Spent', value: 933800 },
    highlight: 'food',
  },
  'spent and left': {
    kind: 'donut',
    title: 'How much of the budget is left?',
    takeaway: 'RM9,338.00 spent and RM5,662.00 left of the RM15,000.00 budget.',
    unit: 'sen',
    parts: [
      { key: 'spent', label: 'Spent', value: 933800, role: 'accent' },
      { key: 'left', label: 'Left', value: 566200, role: 'context' },
    ],
  },
};
