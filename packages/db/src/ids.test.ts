import { readFileSync } from 'node:fs';
import { engine } from '@sen/core/templates';
import { describe, expect, it } from 'vitest';
import { eventId, skeletonHash, templateId, txnId } from './ids';

// The golden file (fixtures/parse/golden.json) is the oracle for templates' hashes and ids, and for the
// transactions a golden event books. Its skeletons and ids come from a Python script, not from this code.
const golden = JSON.parse(readFileSync(new URL('../../../fixtures/parse/golden.json', import.meta.url), 'utf8')) as {
  user: string;
  templates: { key: string; package: string; title: string; text: string; skeletonHash: string; id: string }[];
  events: { name: string; id: string; expect: { booking: { txn: { id: string } | null } | null } }[];
};

// The same vectors are in the shell's IdsTest.kt: the phone and the server must derive the same ids.
const A = '00000000-0000-4000-8000-00000000000a';

describe('derived ids', () => {
  it('an event’s id is of its person and dedupe key', () => {
    expect(eventId(A, 'a'.repeat(64))).toBe('3cdaca7c-ddc1-583c-884e-4fd234d7d9e6');
    expect(eventId(A, '0123456789abcdef'.repeat(4))).toBe('38794c1a-8e54-570c-a02c-53e5613452d3');
  });
  it('another person’s is another id', () => {
    expect(eventId('00000000-0000-4000-8000-00000000000b', 'a'.repeat(64))).not.toBe(eventId(A, 'a'.repeat(64)));
  });
  it('a transaction’s is of its event’s id and its index', () => {
    const e = eventId(A, 'a'.repeat(64));
    expect(txnId(e, 0)).toBe('3aadfde9-d6c7-53fb-86d3-08ffb252fe32');
    expect(txnId(e, 1)).toBe('5b69ef63-d6d3-5bcb-bfd7-3974eea526e5');
  });
});

describe('template hashes and ids (golden)', () => {
  it.each(golden.templates)('$key: its skeleton hash and id are the golden ones', (t) => {
    const hash = skeletonHash(engine.skeleton(t.title, t.text));
    expect(hash).toBe(t.skeletonHash);
    expect(templateId(golden.user, t.package, hash)).toBe(t.id);
  });
});

describe('transaction ids (golden)', () => {
  const booked = golden.events.filter((e) => e.expect.booking?.txn);
  it.each(booked)('$name: its transaction id is the golden one', (e) => {
    expect(txnId(e.id, 0)).toBe(e.expect.booking?.txn?.id);
  });
});

describe('the dedupe key', () => {
  it('is the shell’s: SHA-256 of each field, length-prefixed (DedupeKeyTest.kt)', async () => {
    const { createHash } = await import('node:crypto');
    const { dedupeKey } = await import('./ids');
    expect(dedupeKey('p', 'k', 1, 't', 'x', null)).toBe(createHash('sha256').update('1:p1:k1:11:t1:x0:').digest('hex'));
    expect(dedupeKey('p', 'k', 1, '\u00e9', '', null)).not.toBe(dedupeKey('p', 'k', 1, 'e\u0301', '', null));
    expect(dedupeKey('p', 'k', 1, 'ab', 'c', null)).not.toBe(dedupeKey('p', 'k', 1, 'a', 'bc', null));
  });
});
