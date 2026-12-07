// The template engine (B09): reads a notification with a template and books what the read says. Every rule
// here is the contract in docs/plans/B09-template-engine.md ("The engine's contract"); the Kotlin engine in
// apps/shell/core follows the same page and the same golden file (fixtures/parse/golden.json). Pure: no
// `node:` imports, so the web app may import it. Hashing and ids live in packages/db/src/ids.ts.
import { parseSen } from '../money';
import {
  BLANKS,
  MONEY_KINDS,
  type Account,
  type AccountName,
  type Blank,
  type Booking,
  type Compiled,
  type EngineEvent,
  type Result,
  type Template,
  type TxnKind,
} from './types';

/** The mask's bullet, U+2022. */
const BULLET = String.fromCharCode(0x2022);

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
const MINUTE_MS = 60_000;
/** Kuala Lumpur is UTC+8 all year, with no daylight saving: its wall-clock time minus this is UTC. */
const KL_OFFSET_MS = 8 * HOUR_MS;
/**
 * 400 Gregorian years are exactly 146,097 days, so a year plus 400 keeps the calendar. Date.UTC reads
 * years 0 to 99 as 1900 to 1999; adding 400 first (and taking this back off) keeps every year as it is.
 */
const CYCLE_400_MS = 146_097 * DAY_MS;

/** The curly quotes and modifier letters the contract maps to a straight `'`: U+2018, U+2019, U+02BC, U+2032. */
const QUOTE_CODES: ReadonlySet<number> = new Set([0x2018, 0x2019, 0x02bc, 0x2032]);

/**
 * Whether a code point is one of the whitespace-like characters the contract collapses: U+0009 to U+000D, U+0020,
 * U+0085, U+00A0, U+1680, U+2000 to U+200A, U+2028, U+2029, U+202F, U+205F, U+3000 and U+FEFF.
 */
function isSpaceLike(c: number): boolean {
  return (
    (c >= 0x0009 && c <= 0x000d) ||
    c === 0x0020 ||
    c === 0x0085 ||
    c === 0x00a0 ||
    c === 0x1680 ||
    (c >= 0x2000 && c <= 0x200a) ||
    c === 0x2028 ||
    c === 0x2029 ||
    c === 0x202f ||
    c === 0x205f ||
    c === 0x3000 ||
    c === 0xfeff
  );
}

/**
 * Text as the engine reads it (steps 1 to 4 of the contract): NFC; the curly quotes become `'`; every run of
 * whitespace-like characters becomes one space, and none is left at either end. Case is kept.
 */
export function normalise(s: string | null | undefined): string {
  if (!s) return '';
  let out = '';
  let pendingSpace = false;
  for (const raw of s.normalize('NFC')) {
    const code = raw.codePointAt(0) ?? 0;
    if (isSpaceLike(code)) {
      // A run of spaces before any text is dropped; one after text waits for the next character.
      pendingSpace = out !== '';
      continue;
    }
    if (pendingSpace) out += ' ';
    pendingSpace = false;
    out += QUOTE_CODES.has(code) ? "'" : raw;
  }
  return out;
}

/** The body the text template is matched against: `big_text` when it's non-empty after normalising, else `text`. */
export function body(event: Pick<EngineEvent, 'text' | 'bigText'>): string {
  const big = normalise(event.bigText);
  return big !== '' ? big : normalise(event.text);
}

/** The skeleton: normalised title, a newline, normalised text; blanks left as their tokens. */
export function skeleton(title: string, text: string): string {
  return `${normalise(title)}\n${normalise(text)}`;
}

// ---- compiling -------------------------------------------------------------------------------------

type Token = { lit: string } | { blank: Blank };

const BLANK_NAMES: ReadonlySet<string> = new Set<string>(BLANKS);

/** Splits normalised text into literal runs and blanks, refusing anything a template may not contain. */
function tokenise(src: string): Token[] {
  const tokens: Token[] = [];
  let lit = '';
  let i = 0;
  while (i < src.length) {
    const ch = src.charAt(i);
    if (ch === '}') throw new Error(`a } outside a blank, in "${src}"`);
    if (ch !== '{') {
      lit += ch;
      i++;
      continue;
    }
    const close = src.indexOf('}', i);
    if (close === -1) throw new Error(`a { with no }, in "${src}"`);
    const name = src.slice(i + 1, close);
    if (!BLANK_NAMES.has(name)) throw new Error(`an unknown blank {${name}}, in "${src}"`);
    if (lit !== '') tokens.push({ lit });
    lit = '';
    tokens.push({ blank: name as Blank });
    i = close + 1;
  }
  if (lit !== '') tokens.push({ lit });
  return tokens;
}

/** The characters the regular expression syntax gives a meaning to; a literal one gets a backslash. */
const SPECIAL = new Set(['^', '$', '\\', '.', '*', '+', '?', '(', ')', '[', ']', '{', '}', '|', '/']);

/** A literal run, escaped character by character: every digit also matches the bullet of a masked amount. */
function escapeLiteral(lit: string): string {
  let out = '';
  for (const ch of lit) {
    if (SPECIAL.has(ch)) out += `\\${ch}`;
    else if (ch >= '0' && ch <= '9') out += `[${ch}${BULLET}]`;
    else out += ch;
  }
  return out;
}

/** A digit, or the mask's bullet (D119): a masked event still reads. */
const D = `[0-9${BULLET}]`;
/** A ringgit amount in integer sen's own grammar (parseSen): no leading zero, commas in threes, two decimals at most. */
const AMOUNT = '(?:[1-9][0-9]{0,2}(?:,[0-9]{3})+|[1-9][0-9]*|0)(?:\\.[0-9]{1,2})?';

/** Each blank's fixed pattern (the contract's table). Only the groups around them are capturing. */
const BLANK_PATTERN: Record<Blank, string> = {
  amount: AMOUNT,
  balance: AMOUNT,
  name: '.+?',
  merchant: '.+?',
  service: '.+?',
  account: '.+?',
  reference: '[^ ]+',
  date: `${D}{1,2}/${D}{1,2}/${D}{4}`,
  time: `${D}{1,2}:${D}{2} ?(?:AM|PM|am|pm)`,
  any: '.*?',
};

/** A pattern whole: the source is ours (escaped literals and the fixed blank patterns), never text a person typed. */
function anchored(src: string): RegExp {
  // eslint-disable-next-line security/detect-non-literal-regexp -- built only from escaped literals and the fixed blank patterns above
  return new RegExp(`^(?:${src})$`, 'u');
}

/** One side's pattern source, and the blank each of its groups reads. */
function sourceOf(tokens: readonly Token[]): { src: string; groups: Blank[] } {
  let src = '';
  const groups: Blank[] = [];
  for (const t of tokens) {
    if ('lit' in t) {
      src += escapeLiteral(t.lit);
    } else {
      src += `(${BLANK_PATTERN[t.blank]})`;
      groups.push(t.blank);
    }
  }
  return { src, groups };
}

/** Compiles a template into its two anchored patterns. Throws, naming the reason, for what the contract refuses. */
export function compile(template: Template): Compiled {
  const titleTokens = tokenise(normalise(template.title));
  const textTokens = tokenise(normalise(template.text));
  const hasAmount = [...titleTokens, ...textTokens].some((t) => 'blank' in t && t.blank === 'amount');
  if ((MONEY_KINDS as readonly string[]).includes(template.kind) && !hasAmount) {
    throw new Error(`a ${template.kind} template with no {amount}`);
  }
  const title = sourceOf(titleTokens);
  const text = sourceOf(textTokens);
  return {
    template,
    title: anchored(title.src),
    text: anchored(text.src),
    groups: [...title.groups, ...text.groups],
  };
}

// ---- reading -----------------------------------------------------------------------------------------

/** A day, a month and a year, checked to be a real date. */
interface CivilDate {
  year: number;
  month: number;
  day: number;
}

/** The digits of a run of ASCII digits, folded one digit at a time. */
function digitsOf(text: string): number {
  let n = 0;
  for (const ch of text) n = n * 10 + (ch.charCodeAt(0) - 48);
  return n;
}

const DATE_TEXT = /^([0-9]{1,2})\/([0-9]{1,2})\/([0-9]{4})$/;
const TIME_TEXT = /^([0-9]{1,2}):([0-9]{2}) ?(AM|PM|am|pm)$/;

/** `{date}` as day/month/year, or null when it holds a bullet or isn't a real date. */
function parseDate(text: string | undefined): CivilDate | null {
  if (text === undefined || text.includes(BULLET)) return null;
  const m = DATE_TEXT.exec(text);
  if (!m) return null;
  const day = digitsOf(m[1]!);
  const month = digitsOf(m[2]!);
  const year = digitsOf(m[3]!);
  if (day < 1 || month < 1 || month > 12) return null;
  // Date.UTC rolls an impossible day into the next month, so a date that comes back changed is not real.
  const probe = new Date(Date.UTC(year + 400, month - 1, day));
  if (probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) return null;
  return { year, month, day };
}

/** `{time}` as minutes after KL midnight, or null when it holds a bullet or isn't a 12-hour clock time. 12 AM is 0; 12 PM is 12. */
function parseTime(text: string | undefined): number | null {
  if (text === undefined || text.includes(BULLET)) return null;
  const m = TIME_TEXT.exec(text);
  if (!m) return null;
  const hour = digitsOf(m[1]!);
  const minute = digitsOf(m[2]!);
  if (hour < 1 || hour > 12 || minute > 59) return null;
  const pm = m[3]!.toUpperCase() === 'PM';
  return ((hour % 12) + (pm ? 12 : 0)) * 60 + minute;
}

/** Epoch milliseconds of a KL wall-clock time, as if it were UTC (the caller takes KL_OFFSET_MS off). */
function klWallMidnight(date: CivilDate): number {
  return Date.UTC(date.year + 400, date.month - 1, date.day) - CYCLE_400_MS;
}

/** `YYYY-MM-DDTHH:MM:SSZ` for a whole second, built from its UTC parts. */
function isoSecond(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number, width: number) => String(n).padStart(width, '0');
  return `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1, 2)}-${pad(d.getUTCDate(), 2)}T${pad(d.getUTCHours(), 2)}:${pad(d.getUTCMinutes(), 2)}:${pad(d.getUTCSeconds(), 2)}Z`;
}

/** When the event happened (the contract's rules for `occurredAt`), from the read's date and time and `when`. */
function occurredAt(date: CivilDate | null, time: number | null, whenSec: number): string {
  const klDayStart = Math.floor((whenSec + KL_OFFSET_MS) / DAY_MS) * DAY_MS;
  let ms: number;
  if (date !== null && time !== null) {
    ms = klWallMidnight(date) + time * MINUTE_MS - KL_OFFSET_MS;
  } else if (date !== null) {
    const midnight = klWallMidnight(date);
    ms = midnight === klDayStart ? whenSec : midnight + 12 * HOUR_MS - KL_OFFSET_MS;
  } else if (time !== null) {
    const sameDay = klDayStart + time * MINUTE_MS - KL_OFFSET_MS;
    ms = sameDay > whenSec + 10 * MINUTE_MS ? sameDay - DAY_MS : sameDay;
  } else {
    ms = whenSec;
  }
  return isoSecond(ms);
}

/** The amount text as sen, or null when parseSen refuses it. */
export function amountToSen(text: string): number | null {
  const r = parseSen(text);
  return r.ok ? r.sen : null;
}

/**
 * What one template read from one event, or null when either pattern doesn't match whole or an amount or
 * balance is refused. The first occurrence of a blank is the value kept; every amount and balance is checked.
 */
export function read(compiled: Compiled, event: EngineEvent): Result | null {
  const titleMatch = compiled.title.exec(normalise(event.title));
  if (!titleMatch) return null;
  const textMatch = compiled.text.exec(body(event));
  if (!textMatch) return null;
  const titleGroups = titleMatch.length - 1;

  const first = new Map<Blank, string>();
  for (let i = 0; i < compiled.groups.length; i++) {
    const blank = compiled.groups[i]!;
    const value = i < titleGroups ? titleMatch[i + 1]! : textMatch[i - titleGroups + 1]!;
    // A refused amount or balance means the template doesn't read the event, wherever it sits.
    if ((blank === 'amount' || blank === 'balance') && amountToSen(value) === null) return null;
    if (!first.has(blank)) first.set(blank, value);
  }

  const sen = (b: Blank): number | null => {
    const v = first.get(b);
    return v === undefined ? null : amountToSen(v);
  };
  const text = (b: Blank): string | null => first.get(b) ?? null;
  const ref = first.get('reference');

  return {
    kind: compiled.template.kind,
    amount: sen('amount'),
    balance: sen('balance'),
    name: text('name'),
    merchant: text('merchant'),
    service: text('service'),
    account: text('account'),
    reference: ref === undefined || ref.includes(BULLET) ? null : ref,
    occurredAt: occurredAt(
      parseDate(first.get('date')),
      parseTime(first.get('time')),
      Math.floor(event.when / 1000) * 1000,
    ),
  };
}

/**
 * The template that reads the event, and its read: only templates for the event's app, never rejected ones;
 * active before provisional; then ascending id. The first that reads wins.
 */
export function pick(compiled: readonly Compiled[], event: EngineEvent): { template: Template; result: Result } | null {
  const rank = (c: Compiled) => (c.template.status === 'active' ? 0 : 1);
  const candidates = compiled
    .filter((c) => c.template.package === event.package && c.template.status !== 'rejected')
    .sort((a, b) => {
      if (rank(a) !== rank(b)) return rank(a) - rank(b);
      return a.template.id < b.template.id ? -1 : a.template.id > b.template.id ? 1 : 0;
    });
  for (const c of candidates) {
    const result = read(c, event);
    if (result !== null) return { template: c.template, result };
  }
  return null;
}

const AMOUNT_SHAPE = /(?:RM|MYR) ?[0-9]/;

/** Whether a title or body shows a money amount, the way a bank writes it: `RM` or `MYR`, then a digit. */
export function hasAmount(title: string | null, body: string): boolean {
  return AMOUNT_SHAPE.test(normalise(title)) || AMOUNT_SHAPE.test(normalise(body));
}

// ---- booking ---------------------------------------------------------------------------------------

/** The account a read's transaction goes to: the template's, then the account named on it, then the app's one. */
function accountFor(
  template: Template,
  result: Result,
  event: EngineEvent,
  accounts: readonly Account[],
  accountNames: readonly AccountName[],
): string | null {
  if (template.accountId !== null) return template.accountId;
  const label = result.account;
  if (label !== null) {
    const named = accountNames.find((n) => n.package === event.package && n.label === label);
    if (named) return named.accountId;
  }
  const own = accounts.filter((a) => !a.archived && a.notifierPackage === event.package);
  return own.length === 1 ? own[0]!.id : null;
}

/** What a read makes: the event's status, and the one transaction a money read books (none for the rest). */
export function book(
  template: Template,
  result: Result,
  event: EngineEvent,
  accounts: readonly Account[],
  accountNames: readonly AccountName[],
  txnId: (eventId: string, index: number) => string,
): Booking {
  const templateId = template.id;
  if (template.kind === 'ignore') return { eventStatus: 'ignored', templateId, txn: null };
  if (template.kind === 'hold' || template.kind === 'context') return { eventStatus: 'parsed', templateId, txn: null };

  if (result.amount === null) throw new Error(`a ${template.kind} read with no amount`);
  let direction: 'out' | 'in';
  let kind: TxnKind;
  if (template.kind === 'out') {
    direction = 'out';
    kind = 'spend';
  } else if (template.kind === 'in') {
    direction = 'in';
    kind = 'income';
  } else {
    if (template.direction === null) throw new Error('an internal template with no direction');
    direction = template.direction;
    kind = 'transfer';
  }

  return {
    eventStatus: 'parsed',
    templateId,
    txn: {
      id: txnId(event.id, 0),
      accountId: accountFor(template, result, event, accounts, accountNames),
      kind,
      direction,
      amount: result.amount,
      occurredAt: result.occurredAt,
      merchantRaw: result.merchant ?? result.name ?? result.service ?? null,
      status: 'needs_attention',
    },
  };
}
