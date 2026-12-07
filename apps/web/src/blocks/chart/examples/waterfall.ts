import type { WaterfallChart } from '../types';

/** Income less spending to what is left, and a balance that dips below zero before it recovers. */
export const examples: Record<string, WaterfallChart> = {
  'income to what is left': {
    kind: 'waterfall',
    title: 'Where did the income go?',
    takeaway: 'RM2,602.50 is left: RM5,850.00 in, RM3,372.50 out, RM125.00 back.',
    unit: 'sen',
    steps: [
      { key: 'salary', label: 'Salary', value: 585000, type: 'total' },
      { key: 'rent', label: 'Rent', value: -185000, type: 'delta' },
      { key: 'groceries', label: 'Groceries', value: -62450, type: 'delta' },
      { key: 'transport', label: 'Transport', value: -28700, type: 'delta' },
      { key: 'eating', label: 'Eating out', value: -41200, type: 'delta' },
      { key: 'refund', label: 'Refund', value: 12500, type: 'delta' },
      { key: 'other', label: 'Other', value: -19900, type: 'delta' },
      { key: 'left', label: 'Left', value: 260250, type: 'total' },
    ],
  },
  'dips below zero': {
    kind: 'waterfall',
    title: 'Does the balance dip below zero?',
    takeaway: 'The balance dips to −RM470.00 after the bills, and ends the month at RM145.00.',
    unit: 'sen',
    steps: [
      { key: 'start', label: 'Start', value: 15000, type: 'total' },
      { key: 'bills', label: 'Bills', value: -62000, type: 'delta' },
      { key: 'pay', label: 'Pay', value: 90000, type: 'delta' },
      { key: 'food', label: 'Food', value: -28500, type: 'delta' },
      { key: 'left', label: 'Left', value: 14500, type: 'total' },
    ],
  },
};
