import type { TreemapChart } from '../types';

/** A treemap of where the money went: five cells, and nine, where the smallest drop their words. */
export const examples: Record<string, TreemapChart> = {
  'five categories': {
    kind: 'treemap',
    title: 'Where did this month go?',
    takeaway: 'Rent is RM1,850.00 of the RM3,372.50 spent, more than half.',
    unit: 'sen',
    nodes: [
      { key: 'rent', label: 'Rent', value: 185000 },
      { key: 'groceries', label: 'Groceries', value: 62450 },
      { key: 'eating', label: 'Eating out', value: 41200 },
      { key: 'transport', label: 'Transport', value: 28700 },
      { key: 'other', label: 'Other', value: 19900 },
    ],
  },
  'nine categories': {
    kind: 'treemap',
    title: 'Which categories are the big ones?',
    takeaway: 'Rent and groceries are RM2,474.50 of the RM3,751.30 spent.',
    unit: 'sen',
    nodes: [
      { key: 'rent', label: 'Rent', value: 185000, role: 'accent' },
      { key: 'groceries', label: 'Groceries', value: 62450 },
      { key: 'eating', label: 'Eating out', value: 41200 },
      { key: 'transport', label: 'Transport', value: 28700 },
      { key: 'shopping', label: 'Shopping', value: 22600 },
      { key: 'utilities', label: 'Utilities', value: 14300 },
      { key: 'phone', label: 'Phone', value: 9900 },
      { key: 'subscriptions', label: 'Subscriptions', value: 6480 },
      { key: 'gifts', label: 'Gifts', value: 4500 },
    ],
  },
};
