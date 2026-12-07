import { describe, expect, it } from 'vitest';
import { initialState, reduce, tapOutcome } from './interact';

const p = { series: '*', index: 3 };

describe('chart interactions', () => {
  it('the first tap holds, a second on the same point opens', () => {
    const held = reduce(initialState, { type: 'tap', ref: p, x: 10, y: 20 });
    expect(held.held?.ref).toEqual(p);
    expect(tapOutcome(initialState, p)).toBe('hold');
    expect(tapOutcome(held, p)).toBe('open');
    expect(tapOutcome(held, { series: '*', index: 4 })).toBe('hold');
  });
  it('a tap outside lets go, and letting go twice changes nothing', () => {
    const held = reduce(initialState, { type: 'tap', ref: p, x: 1, y: 1 });
    const released = reduce(held, { type: 'release' });
    expect(released.held).toBeNull();
    expect(reduce(released, { type: 'release' })).toBe(released);
  });
  it('the legend hides a series but never the last one, and lets go of the point', () => {
    let s = reduce(initialState, { type: 'tap', ref: p, x: 1, y: 1 });
    s = reduce(s, { type: 'toggle', key: 'a', seriesCount: 2 });
    expect([...s.hidden]).toEqual(['a']);
    expect(s.held).toBeNull();
    s = reduce(s, { type: 'toggle', key: 'b', seriesCount: 2 });
    expect([...s.hidden]).toEqual(['a']);
    s = reduce(s, { type: 'toggle', key: 'a', seriesCount: 2 });
    expect(s.hidden.size).toBe(0);
  });
});
