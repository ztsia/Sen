import type { BarChart } from '../types';

/** One bar for each cycle: the latest in the accent with a median line and value labels, and a negative month. */
export const examples: Record<string, BarChart> = {
  'one cycle highlighted': {
    kind: 'bar',
    title: 'Is this cycle leaving more than usual?',
    takeaway: 'RM662.45 left in August, RM78.25 more than the median of RM584.20.',
    unit: 'sen',
    x: ['Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
    series: [
      {
        key: 'left',
        label: 'Left',
        role: 'accent',
        values: [48520, 61040, 39875, 70310, 55800, 66245],
      },
    ],
    highlight: 5,
    reference: { value: 58420, label: 'Median RM584.20' },
  },
  'a negative month': {
    kind: 'bar',
    title: 'Did money go out more than it came in?',
    takeaway: 'Money went out more than it came in in March (RM234.80) and June (RM120.50).',
    unit: 'sen',
    x: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    series: [
      {
        key: 'net',
        label: 'Net',
        role: 'context',
        values: [84210, 62150, -23480, 71900, 39600, -12050],
      },
    ],
    negativeRole: 'warning',
    valueLabels: true,
  },
};
