import type { FlowChart } from '../types';

/** Income split into buckets and then into outcomes, and a plain two-column flow. */
export const examples: Record<string, FlowChart> = {
  'income into buckets': {
    kind: 'flow',
    title: 'Where does the income go?',
    takeaway: 'Fixed costs take RM2,500.00 of the RM5,850.00 income; savings get RM350.00.',
    unit: 'sen',
    nodes: [
      { key: 'income', label: 'Income' },
      { key: 'fixed', label: 'Fixed costs' },
      { key: 'spending', label: 'Spending' },
      { key: 'savings', label: 'Savings' },
      { key: 'rent', label: 'Rent' },
      { key: 'bills', label: 'Bills' },
      { key: 'food', label: 'Food' },
      { key: 'transport', label: 'Transport' },
    ],
    links: [
      { from: 'income', to: 'fixed', value: 250000 },
      { from: 'income', to: 'spending', value: 300000 },
      { from: 'income', to: 'savings', value: 35000 },
      { from: 'fixed', to: 'rent', value: 185000 },
      { from: 'fixed', to: 'bills', value: 65000 },
      { from: 'spending', to: 'food', value: 242000 },
      { from: 'spending', to: 'transport', value: 58000 },
    ],
  },
  'two columns': {
    kind: 'flow',
    title: 'Did the money go out or stay in?',
    takeaway: 'RM3,077.50 of the RM6,450.00 in is saved, the rest is spent.',
    unit: 'sen',
    nodes: [
      { key: 'salary', label: 'Salary' },
      { key: 'side', label: 'Side gig' },
      { key: 'spent', label: 'Spent' },
      { key: 'saved', label: 'Saved' },
    ],
    links: [
      { from: 'salary', to: 'spent', value: 300000 },
      { from: 'salary', to: 'saved', value: 285000 },
      { from: 'side', to: 'spent', value: 37250 },
      { from: 'side', to: 'saved', value: 22750 },
    ],
  },
};
