import type { RingChart } from '../types';

/** A goal against its target, a ring with no target, and several goals with their total in the middle. */
export const examples: Record<string, RingChart> = {
  'one ring with target': {
    kind: 'ring',
    title: 'How close is the emergency fund to its target?',
    takeaway: 'RM1,200.00 of RM3,000.00 saved, 40%.',
    unit: 'sen',
    legend: 'none',
    rings: [{ key: 'fund', label: 'Emergency fund', value: 120000, target: 300000 }],
  },
  'one ring no target': {
    kind: 'ring',
    title: 'What has this cycle spent so far?',
    takeaway: 'RM245.00 spent this cycle, with no target set.',
    unit: 'sen',
    legend: 'none',
    rings: [{ key: 'spent', label: 'Spent', value: 24500, target: 0 }],
  },
  'three rings with total': {
    kind: 'ring',
    title: 'How far along are the three savings goals together?',
    takeaway: 'RM2,500.00 of RM8,000.00 saved across the three, 31%.',
    unit: 'sen',
    legend: 'amounts',
    total: true,
    rings: [
      { key: 'fund', label: 'Emergency fund', value: 120000, target: 300000 },
      { key: 'holiday', label: 'Holiday', value: 50000, target: 100000 },
      { key: 'car', label: 'Car', value: 80000, target: 400000 },
    ],
  },
};
