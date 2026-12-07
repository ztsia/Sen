// The template engine's contract (B09): what a template is, what reading a notification with it returns, and
// what booking that read makes. The rules each function follows are in docs/plans/B09-template-engine.md
// ("The engine's contract"), and the Kotlin engine in apps/shell/core follows the same page. Pure: no `node:`
// imports, so the web app may import it; hashing and ids live in packages/db/src/ids.ts.

export const BLANKS = [
  'amount',
  'balance',
  'name',
  'merchant',
  'service',
  'account',
  'reference',
  'date',
  'time',
  'any',
] as const;
export type Blank = (typeof BLANKS)[number];

export const TEMPLATE_KINDS = ['out', 'in', 'internal', 'hold', 'context', 'ignore'] as const;
export type TemplateKind = (typeof TEMPLATE_KINDS)[number];
/** The kinds that move money, and so must have an `{amount}`. */
export const MONEY_KINDS: readonly TemplateKind[] = ['out', 'in', 'internal'];

export const IGNORE_REASONS = ['alert', 'promo', 'status', 'otp'] as const;
export type IgnoreReason = (typeof IGNORE_REASONS)[number];

export const TEMPLATE_STATUSES = ['provisional', 'active', 'rejected'] as const;
export type TemplateStatus = (typeof TEMPLATE_STATUSES)[number];

/** A template as the engine needs it: a `parse_templates` row, or one from the golden file. */
export interface Template {
  id: string;
  package: string;
  kind: TemplateKind;
  /** Only for `ignore`. */
  ignoreReason: IgnoreReason | null;
  /** Only for `internal`: the notifying account's side. */
  direction: 'out' | 'in' | null;
  accountId: string | null;
  status: TemplateStatus;
  /** The bank's wording with blanks, such as `RM{amount} paid at {merchant} using your {account}.` */
  title: string;
  text: string;
}

/** A notification as the engine reads it: a `bank_events` row, or the listener's event before it's stored. */
export interface EngineEvent {
  /** The event's id (`eventId(user, dedupeKey)`); the transaction's id derives from it. */
  id: string;
  package: string;
  title: string | null;
  text: string | null;
  bigText: string | null;
  /** The app's own `when` (`notified_at`), epoch milliseconds. */
  when: number;
}

/** A template compiled into its two anchored patterns. Opaque outside the engine. */
export interface Compiled {
  template: Template;
  title: RegExp;
  text: RegExp;
  /** The blank each capturing group reads, in order, title's groups first. */
  groups: Blank[];
}

/** What one template read from one event. Amounts are integer sen. */
export interface Result {
  kind: TemplateKind;
  amount: number | null;
  balance: number | null;
  name: string | null;
  merchant: string | null;
  service: string | null;
  account: string | null;
  reference: string | null;
  /** `YYYY-MM-DDTHH:MM:SSZ`, truncated to the second. */
  occurredAt: string;
}

export interface Account {
  id: string;
  notifierPackage: string | null;
  archived: boolean;
}

export interface AccountName {
  package: string;
  label: string;
  accountId: string;
}

export type TxnKind = 'spend' | 'income' | 'transfer';

/** What a read makes: the event's new status, and the transaction it books, if any. */
export interface Booking {
  eventStatus: 'parsed' | 'ignored';
  templateId: string;
  txn: {
    id: string;
    accountId: string | null;
    kind: TxnKind;
    direction: 'out' | 'in';
    amount: number;
    occurredAt: string;
    merchantRaw: string | null;
    status: 'needs_attention';
  } | null;
}

/** The engine's functions, as `index.ts` exports them; the Kotlin engine has the same names. */
export interface Engine {
  normalise(s: string | null | undefined): string;
  /** `big_text` when it's non-empty after normalising, otherwise `text`. */
  body(event: Pick<EngineEvent, 'text' | 'bigText'>): string;
  skeleton(title: string, text: string): string;
  /** Throws an `Error` naming the reason: an unknown blank, a stray brace, a money kind with no `{amount}`. */
  compile(template: Template): Compiled;
  /** Null when either pattern doesn't match whole, or an amount or balance is refused. */
  read(compiled: Compiled, event: EngineEvent): Result | null;
  /** Rejected never tried; active before provisional; then ascending id. The first that reads wins. */
  pick(compiled: readonly Compiled[], event: EngineEvent): { template: Template; result: Result } | null;
  hasAmount(title: string | null, body: string): boolean;
  /** Null amount text when refused (leading zero, bad commas, three decimals, over MAX_SEN). */
  amountToSen(text: string): number | null;
  /** `txnId` is passed in, since ids hash and the engine doesn't. */
  book(
    template: Template,
    result: Result,
    event: EngineEvent,
    accounts: readonly Account[],
    accountNames: readonly AccountName[],
    txnId: (eventId: string, index: number) => string,
  ): Booking;
}
