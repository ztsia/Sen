import * as fns from './engine';
import type { Engine } from './types';

export * from './types';
export * from './engine';

/** The engine as one object, for callers that pass it around (the web app's backend, the tests). */
export const engine: Engine = {
  normalise: fns.normalise,
  body: fns.body,
  skeleton: fns.skeleton,
  compile: fns.compile,
  read: fns.read,
  pick: fns.pick,
  hasAmount: fns.hasAmount,
  amountToSen: fns.amountToSen,
  book: fns.book,
};
