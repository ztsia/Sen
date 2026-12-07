import { describe, expect, it } from 'vitest';
import goldenJson from '../../../../fixtures/parse/golden.json';
import { engine, type EngineEvent, type Template } from './index';

// The shared golden file (fixtures/parse/README.md): the Kotlin engine reads the same file, so every
// expectation here is the contract's, written by hand, never this engine's output.
const golden = goldenJson as Golden;

interface GoldenTemplate {
  key: string;
  package: string;
  kind: Template['kind'];
  ignoreReason: Template['ignoreReason'];
  direction: Template['direction'];
  accountId: string | null;
  status: Template['status'];
  title: string;
  text: string;
  skeleton: string;
  skeletonHash: string;
  id: string;
}

interface GoldenEvent {
  name: string;
  id: string;
  package: string;
  title: string | null;
  text: string | null;
  bigText: string | null;
  when: number;
  expect: {
    template: string | null;
    status: 'parsed' | 'ignored' | 'skipped' | 'unparsed';
    result: Record<string, unknown> | null;
    booking: {
      eventStatus: 'parsed' | 'ignored';
      templateId: string;
      txn: (Record<string, unknown> & { id: string }) | null;
    } | null;
  };
}

interface Golden {
  user: string;
  accounts: { id: string; notifierPackage: string | null; archived: boolean }[];
  accountNames: { package: string; label: string; accountId: string }[];
  normalise: [string, string][];
  amounts: [string, number | null][];
  templates: GoldenTemplate[];
  refused: { title: string; text: string; kind: Template['kind']; why: string }[];
  events: GoldenEvent[];
}

/** A golden template as the engine takes it (`key`, `skeleton`, `skeletonHash` are the oracle's). */
const asTemplate = (t: GoldenTemplate): Template => ({
  id: t.id,
  package: t.package,
  kind: t.kind,
  ignoreReason: t.ignoreReason,
  direction: t.direction,
  accountId: t.accountId,
  status: t.status,
  title: t.title,
  text: t.text,
});

/** The stand-in for `txnId`: the real one is in packages/db and is checked by ids.test.ts. */
const txnStub = (eventId: string, index: number) => `txn:${eventId}:${index}`;

const keyOf = new Map(golden.templates.map((t) => [t.id, t.key]));

describe('normalise (golden)', () => {
  it.each(golden.normalise)('normalises %j', (input, output) => {
    expect(engine.normalise(input)).toBe(output);
  });
  it('treats null and undefined as empty', () => {
    expect(engine.normalise(null)).toBe('');
    expect(engine.normalise(undefined)).toBe('');
  });
});

describe('amountToSen (golden)', () => {
  it.each(golden.amounts)('reads %j as %j', (text, sen) => {
    expect(engine.amountToSen(text)).toBe(sen);
  });
});

describe('templates (golden)', () => {
  it.each(golden.templates)('$key: its skeleton, and it compiles', (t) => {
    expect(engine.skeleton(t.title, t.text)).toBe(t.skeleton);
    expect(() => engine.compile(asTemplate(t))).not.toThrow();
  });
});

describe('refused templates (golden)', () => {
  it.each(golden.refused)('refuses a template: $why', (r) => {
    const template: Template = {
      id: '00000000-0000-4000-8000-0000000000ff',
      package: 'my.rytbank.app',
      kind: r.kind,
      ignoreReason: null,
      direction: null,
      accountId: null,
      status: 'active',
      title: r.title,
      text: r.text,
    };
    expect(() => engine.compile(template)).toThrow();
  });
});

describe('events (golden)', () => {
  const compiled = golden.templates.map((t) => engine.compile(asTemplate(t)));

  it.each(golden.events)('$name', (e) => {
    const event: EngineEvent = {
      id: e.id,
      package: e.package,
      title: e.title,
      text: e.text,
      bigText: e.bigText,
      when: e.when,
    };
    const winner = engine.pick(compiled, event);
    const gotKey = winner ? (keyOf.get(winner.template.id) ?? null) : null;
    expect(gotKey).toBe(e.expect.template);

    if (!winner) {
      // No template read it: skipped when nothing in it is a money amount, otherwise unparsed (B10 drafts).
      const status = engine.hasAmount(event.title, engine.body(event)) ? 'unparsed' : 'skipped';
      expect(status).toBe(e.expect.status);
      expect(e.expect.result).toBeNull();
      expect(e.expect.booking).toBeNull();
      return;
    }

    expect(winner.result).toStrictEqual(e.expect.result);

    const booking = engine.book(winner.template, winner.result, event, golden.accounts, golden.accountNames, txnStub);
    // The transaction id is checked against the real txnId in ids.test.ts; here the stub stands in for it.
    const want = e.expect.booking && {
      ...e.expect.booking,
      txn: e.expect.booking.txn && { ...e.expect.booking.txn, id: txnStub(e.id, 0) },
    };
    expect(booking).toStrictEqual(want);
    expect(booking.eventStatus).toBe(e.expect.status);
  });
});
