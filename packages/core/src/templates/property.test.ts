import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import goldenJson from '../../../../fixtures/parse/golden.json';
import { MAX_SEN } from '../money';
import { engine, type Blank, type Template } from './index';

// Fixed seed and 300 runs each, so CI sees the same cases every time (B09 Done-when 2).
const OPTS = { seed: 20261207, numRuns: 300 };

const golden = goldenJson as { templates: (Template & { key: string })[] };

const asTemplate = ({ key: _key, ...t }: Template & { key: string }): Template => ({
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

/** The money templates: the kinds that move money, rejected ones included (the golden file keeps one). */
const moneyTemplates = golden.templates.filter((t) => t.kind === 'out' || t.kind === 'in' || t.kind === 'internal');

// ---- amounts ---------------------------------------------------------------------------------------

/** `1234` becomes `1,234`: thousands separators in threes. */
function commas(digits: string): string {
  let out = '';
  for (let i = 0; i < digits.length; i++) {
    if (i > 0 && (digits.length - i) % 3 === 0) out += ',';
    out += digits[i];
  }
  return out;
}

/** Every text the amount pattern accepts for `sen`: with or without commas, and 0, 1 or 2 decimals where the value allows. */
function amountForms(sen: number): string[] {
  const ringgit = Math.trunc(sen / 100);
  const cents = sen % 100;
  const wholes = [String(ringgit)];
  if (ringgit >= 1000) wholes.push(commas(String(ringgit)));
  const decimals: string[] = [];
  if (cents === 0) decimals.push('');
  if (cents % 10 === 0) decimals.push(`.${cents / 10}`);
  decimals.push(`.${String(cents).padStart(2, '0')}`);
  return wholes.flatMap((w) => decimals.map((d) => `${w}${d}`));
}

describe('amountToSen (property)', () => {
  it('reads every accepted form of a whole sen back to exactly that sen, as an integer', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: MAX_SEN }), (sen) => {
        for (const text of amountForms(sen)) {
          const got = engine.amountToSen(text);
          expect(got, text).toBe(sen);
          expect(Number.isInteger(got), text).toBe(true);
        }
      }),
      OPTS,
    );
  });

  it('never returns anything but an integer within MAX_SEN, for any text', () => {
    fc.assert(
      fc.property(fc.string(), (text) => {
        const got = engine.amountToSen(text);
        expect(got === null || (Number.isInteger(got) && got <= MAX_SEN)).toBe(true);
      }),
      OPTS,
    );
    fc.assert(
      fc.property(charsOf([...'0123456789.,'], 0, 20), (text) => {
        const got = engine.amountToSen(text);
        expect(got === null || (Number.isInteger(got) && got <= MAX_SEN)).toBe(true);
      }),
      OPTS,
    );
  });
});

// ---- templates filled and read back ----------------------------------------------------------------

type Part = { lit: string } | { blank: Blank };

/** A template's text as literal runs and blanks, in order. The text is already normalised. */
function partsOf(src: string): Part[] {
  const parts: Part[] = [];
  src.split(/\{([a-z]+)\}/).forEach((piece, i) => {
    if (piece === '') return;
    parts.push(i % 2 === 0 ? { lit: piece } : { blank: piece as Blank });
  });
  return parts;
}

/** The blanks that read up to the next literal run (`.+?`, `.*?`): a shorter match could take the text. */
const LAZY: ReadonlySet<Blank> = new Set<Blank>(['name', 'merchant', 'service', 'account', 'any']);

/** What a blank's value should read as. */
type Val =
  | { kind: 'sen'; sen: number }
  | { kind: 'text'; text: string }
  | { kind: 'date'; year: number; month: number; day: number }
  | { kind: 'time'; hour24: number; minute: number };

/** One part, filled: its text, and for a blank its value as the engine should read it. */
interface Filled {
  text: string;
  blank?: Blank;
  val?: Val;
}

const TEXT_CHARS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz /@'.-"];
const REFERENCE_CHARS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-'];
/** Characters a mutation may put in a literal run: none is a digit, a space or the bullet. */
const REPLACEMENTS = ['x', 'Q', '#', '%', '&', '~', '*', '@', '!', '+'];

/** Strings of 'min' to 'max' characters, each from `chars` (fast-check 4 has no stringOf). */
const charsOf = (chars: readonly string[], min: number, max: number): fc.Arbitrary<string> =>
  fc.array(fc.constantFrom(...chars), { minLength: min, maxLength: max }).map((a) => a.join(''));

const daysIn = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();

/**
 * Whether a value can sit before the literal `follow` without a shorter lazy match taking the text: the
 * value holds no literal run of the template, has no stray spaces at its ends, and no tail of it starts
 * with `follow`.
 */
function safeBefore(v: string, runs: readonly string[], follow: string | undefined): boolean {
  if (v !== v.trim()) return false;
  if (runs.some((r) => v.includes(r))) return false;
  if (follow === undefined) return true;
  const joined = v + follow;
  for (let k = 1; k < v.length; k++) if (joined.slice(k).startsWith(follow)) return false;
  return true;
}

function blankArb(blank: Blank, follow: string | undefined, runs: readonly string[]): fc.Arbitrary<Filled> {
  switch (blank) {
    case 'amount':
    case 'balance':
      return fc
        .integer({ min: 0, max: MAX_SEN })
        .chain((sen) =>
          fc.constantFrom(...amountForms(sen)).map((text): Filled => ({ text, blank, val: { kind: 'sen', sen } })),
        );
    case 'date':
      return fc.integer({ min: 2000, max: 2099 }).chain((year) =>
        fc.integer({ min: 1, max: 12 }).chain((month) =>
          fc.integer({ min: 1, max: daysIn(year, month) }).map((day): Filled => ({
            text: `${day}/${month}/${year}`,
            blank,
            val: { kind: 'date', year, month, day },
          })),
        ),
      );
    case 'time':
      return fc
        .tuple(
          fc.integer({ min: 1, max: 12 }),
          fc.integer({ min: 0, max: 59 }),
          fc.constantFrom('AM', 'PM', 'am', 'pm'),
          fc.boolean(),
        )
        .map(([hour, minute, meridiem, space]): Filled => ({
          text: `${hour}:${String(minute).padStart(2, '0')}${space ? ' ' : ''}${meridiem}`,
          blank,
          val: { kind: 'time', hour24: (hour % 12) + (meridiem.toUpperCase() === 'PM' ? 12 : 0), minute },
        }));
    case 'reference':
      return charsOf(REFERENCE_CHARS, 1, 12)
        .filter((v) => safeBefore(v, runs, follow))
        .map((text): Filled => ({ text, blank, val: { kind: 'text', text } }));
    case 'any':
      return charsOf(TEXT_CHARS, 0, 20)
        .filter((v) => safeBefore(v, runs, follow))
        .map((text): Filled => ({ text, blank }));
    default:
      return charsOf(TEXT_CHARS, 1, 20)
        .filter((v) => safeBefore(v, runs, follow))
        .map((text): Filled => ({ text, blank, val: { kind: 'text', text } }));
  }
}

/** Every part of one string, filled: literals as they are, each blank with a random value. One entry per part. */
function fillsFor(src: string, runs: readonly string[]): fc.Arbitrary<Filled[]> {
  const ps = partsOf(src);
  const arbs = ps.map((p, i): fc.Arbitrary<Filled> => {
    if ('lit' in p) return fc.constant({ text: p.lit });
    const next = ps[i + 1];
    const follow = next && 'lit' in next ? next.lit : undefined;
    return blankArb(p.blank, follow, runs);
  });
  return fc.tuple(...arbs) as fc.Arbitrary<Filled[]>;
}

const render = (fills: readonly Filled[]) => fills.map((f) => f.text).join('');

/** The literal runs of a template, title and text: no value may contain one. */
function literalRunsOf(...srcs: string[]): string[] {
  return srcs.flatMap((src) => partsOf(src).flatMap((p) => ('lit' in p && p.lit.trim() !== '' ? [p.lit] : [])));
}

/** A literal run that a change of one character must break: no lazy blank may absorb the change. */
function mutableRuns(side: 'title' | 'text', ps: Part[]): { side: 'title' | 'text'; index: number }[] {
  const found: { side: 'title' | 'text'; index: number }[] = [];
  ps.forEach((p, i) => {
    if (!('lit' in p)) return;
    const left = ps[i - 1];
    const right = ps[i + 1];
    const anchoredOrFixedLeft = left === undefined || !('blank' in left) || !LAZY.has(left.blank);
    const anchoredOrFixedRight = right === undefined || !('blank' in right) || !LAZY.has(right.blank);
    const changeable = [...p.lit].some((ch) => !/[0-9 ]/.test(ch));
    if (anchoredOrFixedLeft && anchoredOrFixedRight && changeable) found.push({ side, index: i });
  });
  return found;
}

const isoOf = (ms: number) => new Date(ms).toISOString().replace('.000Z', 'Z');
const ISO_SECOND = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

const WHEN_MIN = Date.UTC(2000, 0, 1);
const WHEN_MAX = Date.UTC(2099, 11, 31, 23, 59, 59, 999);

describe.each(moneyTemplates)('$key, filled and read back (property)', (t) => {
  const titleSrc = engine.normalise(t.title);
  const textSrc = engine.normalise(t.text);
  const runs = literalRunsOf(titleSrc, textSrc);
  const compiled = engine.compile(asTemplate(t));
  const mutable = [...mutableRuns('title', partsOf(titleSrc)), ...mutableRuns('text', partsOf(textSrc))];

  it('reads back the values it was filled with, normalised, with an integer amount', () => {
    const arb = fc.tuple(
      fillsFor(titleSrc, runs),
      fillsFor(textSrc, runs),
      fc.integer({ min: WHEN_MIN, max: WHEN_MAX }),
    );
    fc.assert(
      fc.property(arb, ([title, text, when]) => {
        const r = engine.read(compiled, {
          id: 'e',
          package: t.package,
          title: render(title),
          text: render(text),
          bigText: null,
          when,
        });
        expect(r).not.toBeNull();
        if (r === null) return;

        // The first occurrence of each blank is the one kept.
        const first = new Map<Blank, Val>();
        for (const f of [...title, ...text]) if (f.blank && f.val && !first.has(f.blank)) first.set(f.blank, f.val);
        const sen = (b: Blank): number | null => {
          const v = first.get(b);
          return v?.kind === 'sen' ? v.sen : null;
        };
        const str = (b: Blank): string | null => {
          const v = first.get(b);
          return v?.kind === 'text' ? v.text.replace(/ +/g, ' ') : null;
        };

        expect(r).toStrictEqual({
          kind: t.kind,
          amount: sen('amount'),
          balance: sen('balance'),
          name: str('name'),
          merchant: str('merchant'),
          service: str('service'),
          account: str('account'),
          reference: str('reference'),
          occurredAt: r.occurredAt,
        });
        if (r.amount !== null) expect(Number.isSafeInteger(r.amount)).toBe(true);

        const d = first.get('date');
        const tm = first.get('time');
        if (d?.kind === 'date' && tm?.kind === 'time') {
          // Both read: that KL wall-clock time, minus 8 hours.
          expect(r.occurredAt).toBe(isoOf(Date.UTC(d.year, d.month - 1, d.day, tm.hour24, tm.minute) - 8 * 3_600_000));
        } else if (!d && !tm) {
          // Neither: `when`, truncated to the second.
          expect(r.occurredAt).toBe(isoOf(Math.floor(when / 1000) * 1000));
        } else {
          // One of the two: which day it lands on depends on `when`; the golden file checks that. Here, its shape.
          expect(r.occurredAt).toMatch(ISO_SECOND);
        }
      }),
      OPTS,
    );
  });

  if (mutable.length === 0) {
    // Skipped, and listed as skipped: every literal run here sits next to a lazy blank, which could absorb a change.
    it.skip('a changed literal run stops the match (no run here is safe to change)', () => undefined);
  } else {
    it('stops matching when one character of a literal run changes', () => {
      const arb = fc.tuple(
        fillsFor(titleSrc, runs),
        fillsFor(textSrc, runs),
        fc.integer({ min: WHEN_MIN, max: WHEN_MAX }),
        fc.nat(),
        fc.nat(),
        fc.nat(),
      );
      fc.assert(
        fc.property(arb, ([title, text, when, pickRun, pickChar, pickRep]) => {
          const choice = mutable[pickRun! % mutable.length]!;
          const fills = choice.side === 'title' ? title : text;
          const chars = [...fills[choice.index]!.text];
          const editable = chars.flatMap((ch, i) => (/[0-9 ]/.test(ch) ? [] : [i]));
          const at = editable[pickChar! % editable.length]!;
          const original = chars[at]!;
          const pool = REPLACEMENTS.filter((c) => c !== original);
          chars[at] = pool[pickRep! % pool.length]!;
          const mutated: Filled = { text: chars.join('') };

          const titleOut = choice.side === 'title' ? title.map((f, i) => (i === choice.index ? mutated : f)) : title;
          const textOut = choice.side === 'text' ? text.map((f, i) => (i === choice.index ? mutated : f)) : text;

          const r = engine.read(compiled, {
            id: 'e',
            package: t.package,
            title: render(titleOut),
            text: render(textOut),
            bigText: null,
            when,
          });
          expect(r).toBeNull();
        }),
        OPTS,
      );
    });
  }
});
