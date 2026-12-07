import { and, asc, desc, eq, gte, inArray, isNull, lt, sql, type SQL } from 'drizzle-orm';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';
import { Hono } from 'hono';
import { z } from 'zod';
import { addDays, cycleOf, klDay, monthCycles, payCycles, type Cycle } from '@sen/core/cycles';
import { Day, Id, type Transaction, type TxnSource } from '@sen/core/schema';
import type { PaymentRow, PaymentsView, RowMarkKind, SkippedView, TxnView } from '@sen/core/views';
import { schema } from '@sen/db';
import type { Env } from './context';
import type { Db } from './db';
import { notFound, parse } from './errors';

/**
 * The payments the person has (B09, screens.md `payments`, `txn`, `skipped`): the transactions their
 * notifications booked, the one payment with what its bank said, and the notifications Sen skipped. Every
 * read runs as the person under RLS, so the database decides whose rows these are; this file shapes them as
 * the views in @sen/core say. Nothing here writes.
 */

/** Kuala Lumpur has no daylight saving, so a KL day starts at +08:00 (spec §7). */
const klStart = (day: string): Date => new Date(`${day}T00:00:00+08:00`);

/**
 * The app's name as the person sees it: their capture choice's label for the package (capture_apps, D86),
 * else the package's own name. The curated list's labels are the shell's, and this server doesn't hold them.
 */
const appName = (label: string | null, pkg: string | null): string | null => label || pkg || null;

/** What each payment adds to the day's spending (screens.md `payments`): the share you bore, of a spend only. */
const spendingOf = (t: { kind: string; amount: number; myShare: number | null }): number =>
  t.kind === 'spend' ? (t.myShare ?? t.amount) : 0;

/** Where a payment came from, in words (patterns.md §7, *Detail page*; the same words as the skeleton's). */
const SOURCE_WORDS: Record<TxnSource, (app: string | null) => string> = {
  notification: (app) => `From ${app ?? 'the bank'}'s notification`,
  manual: () => 'Added by you',
  receipt: () => 'From a receipt',
  inferred: () => 'Filled in from your transfer rule',
  adjustment: () => 'From your balance check',
};

/** The days a query covers, first and last inclusive; both null for every payment. */
interface Scope {
  from: string | null;
  to: string | null;
}

/**
 * The person's cycles: from their salary credits when capture is on (`payCycles`), else calendar months
 * (`monthCycles`, D79). The first day is the earliest account's opening, or the earliest payment's when
 * that's sooner, and today when there's neither. The skeleton's fake has a fixed opening day instead; B13
 * makes the cycles Home's own, and this moves with it.
 */
async function cyclesOf(db: Db, me: string, capture: boolean, today: string): Promise<Cycle[]> {
  const t = schema.transactions;
  const a = schema.accounts;
  const c = schema.categories;
  const accounts = await db.select({ at: a.openingAt }).from(a).where(eq(a.userId, me));
  // the column, not min(): a raw aggregate comes back from the driver as text, where the column comes back as a Date
  const [first] = await db
    .select({ at: t.occurredAt })
    .from(t)
    .where(and(eq(t.userId, me), isNull(t.deletedAt)))
    .orderBy(asc(t.occurredAt))
    .limit(1);
  const opening = [...accounts.map((x) => x.at), first?.at]
    .filter((d): d is Date => d instanceof Date)
    .map(klDay)
    .sort()[0];
  const opened = opening ?? today;
  if (!capture) return monthCycles(opened, today);
  const salary = await db
    .select({ at: t.occurredAt })
    .from(t)
    .innerJoin(c, and(eq(c.userId, t.userId), eq(c.id, t.categoryId)))
    .where(and(eq(t.userId, me), isNull(t.deletedAt), eq(t.kind, 'income'), eq(c.systemKey, 'salary')));
  return payCycles(
    salary.map((x) => klDay(x.at)),
    opened,
    today,
  );
}

/**
 * The days a payments query covers: `all` for every cycle, the cycle named by its id (any day in it), or the
 * current cycle when none is named. A day that's in no cycle has no payments, so `null` (an empty list).
 */
async function scopeOf(db: Db, me: string, capture: boolean, cycle: string | 'all' | undefined): Promise<Scope | null> {
  if (cycle === 'all') return { from: null, to: null };
  const today = klDay(new Date());
  const cycles = await cyclesOf(db, me, capture, today);
  const found = cycleOf(cycles, cycle ?? today);
  return found ? { from: found.start, to: found.end } : null;
}

/**
 * The join from a payment's or a notification's package to the person's live capture choice for it, which holds
 * the app's label (capture_apps). A removed choice is a tombstone, so it doesn't count.
 */
const appLabelOn = (userId: AnyPgColumn, pkg: AnyPgColumn) =>
  and(eq(schema.captureApps.userId, userId), eq(schema.captureApps.package, pkg), isNull(schema.captureApps.deletedAt));

/** A payment's title: its merchant, else its app's name, else *Payment* (screens.md). */
const titleOf = (merchant: string | null, app: string | null): string => merchant || app || 'Payment';

/** The filters' search: a case-insensitive part of the merchant's name, with no pattern syntax to escape. */
const matches = (q: string): SQL => sql`strpos(lower(${schema.transactions.merchantRaw}), lower(${q})) > 0`;

const PaymentsQuery = z.object({
  /** A cycle's id (any day in it), or every cycle. The default is the current cycle. */
  cycle: z.union([Day, z.literal('all')]).optional(),
  accountId: Id.optional(),
  categoryId: Id.optional(),
  /** Accepted and ignored until B13 makes *Shared* (screens.md `payments`). */
  shared: z.string().max(10).optional(),
  q: z.string().max(200).optional(),
});

export function paymentRoutes() {
  const r = new Hono<Env>();

  /** `payments`: the person's transactions, newest first, filtered by cycle, account, category and words. */
  r.get('/payments', async (c) => {
    const f = parse(PaymentsQuery, c.req.query());
    const me = c.var.person.id;
    const capture = c.var.access.features.capture;
    const t = schema.transactions;
    const view: PaymentsView = await c.var.db(async (db) => {
      const scope = await scopeOf(db, me, capture, f.cycle);
      if (!scope) return { rows: [] };
      const where: SQL[] = [eq(t.userId, me), isNull(t.deletedAt)];
      if (scope.from && scope.to)
        where.push(gte(t.occurredAt, klStart(scope.from)), lt(t.occurredAt, klStart(addDays(scope.to, 1))));
      if (f.accountId) where.push(eq(t.accountId, f.accountId));
      if (f.categoryId) where.push(eq(t.categoryId, f.categoryId));
      const q = f.q?.trim();
      if (q) where.push(matches(q));
      const rows = await db
        .select({
          txn: t,
          account: schema.accounts.name,
          category: schema.categories.name,
          eventPackage: schema.bankEvents.package,
          app: schema.captureApps.label,
        })
        .from(t)
        .leftJoin(schema.accounts, and(eq(schema.accounts.userId, t.userId), eq(schema.accounts.id, t.accountId)))
        .leftJoin(
          schema.categories,
          and(eq(schema.categories.userId, t.userId), eq(schema.categories.id, t.categoryId)),
        )
        .leftJoin(
          schema.bankEvents,
          and(eq(schema.bankEvents.userId, t.userId), eq(schema.bankEvents.id, t.bankEventId)),
        )
        .leftJoin(schema.captureApps, appLabelOn(schema.bankEvents.userId, schema.bankEvents.package))
        .where(and(...where))
        .orderBy(desc(t.occurredAt), asc(t.id));
      return {
        rows: rows.map((x): PaymentRow => {
          const marks: RowMarkKind[] = x.txn.status === 'needs_attention' ? ['review'] : [];
          return {
            id: x.txn.id,
            at: x.txn.occurredAt.toISOString(),
            title: titleOf(x.txn.merchantRaw, appName(x.app, x.eventPackage)),
            category: x.category ?? null,
            account: x.account ?? null,
            direction: x.txn.direction,
            kind: x.txn.kind,
            amount: x.txn.amount,
            spending: spendingOf(x.txn),
            marks,
            note: null,
          };
        }),
      };
    });
    return c.json(view);
  });

  /** `txn`: one payment, with what its bank said. A payment that's deleted, or isn't theirs, is not here. */
  r.get('/txn/:id', async (c) => {
    // an id that isn't one is simply not there, as an unknown path is
    const parsed = Id.safeParse(c.req.param('id'));
    if (!parsed.success) throw notFound();
    const id = parsed.data;
    const me = c.var.person.id;
    const t = schema.transactions;
    const view = await c.var.db(async (db): Promise<TxnView | null> => {
      const [x] = await db
        .select({
          txn: t,
          account: schema.accounts.name,
          category: schema.categories.name,
          event: schema.bankEvents,
          app: schema.captureApps.label,
          template: schema.parseTemplates.status,
        })
        .from(t)
        .leftJoin(schema.accounts, and(eq(schema.accounts.userId, t.userId), eq(schema.accounts.id, t.accountId)))
        .leftJoin(
          schema.categories,
          and(eq(schema.categories.userId, t.userId), eq(schema.categories.id, t.categoryId)),
        )
        .leftJoin(
          schema.bankEvents,
          and(eq(schema.bankEvents.userId, t.userId), eq(schema.bankEvents.id, t.bankEventId)),
        )
        .leftJoin(schema.captureApps, appLabelOn(schema.bankEvents.userId, schema.bankEvents.package))
        .leftJoin(
          schema.parseTemplates,
          and(eq(schema.parseTemplates.userId, t.userId), eq(schema.parseTemplates.id, schema.bankEvents.parsedBy)),
        )
        .where(and(eq(t.userId, me), eq(t.id, id), isNull(t.deletedAt)));
      if (!x) return null;
      const txn: Transaction = {
        id: x.txn.id,
        userId: x.txn.userId,
        accountId: x.txn.accountId,
        bankEventId: x.txn.bankEventId,
        occurredAt: x.txn.occurredAt.toISOString(),
        direction: x.txn.direction,
        amount: x.txn.amount,
        currency: x.txn.currency,
        kind: x.txn.kind,
        merchantRaw: x.txn.merchantRaw,
        merchantKey: x.txn.merchantKey,
        categoryId: x.txn.categoryId,
        myShare: x.txn.myShare,
        // not columns yet: a note (B12), a receipt's flag (B15), and the links of a transfer and a refund (B11, B17)
        note: null,
        noReceipt: false,
        source: x.txn.source,
        status: x.txn.status,
        transferGroupId: null,
        linkedTransactionId: null,
        createdAt: x.txn.createdAt.toISOString(),
        updatedAt: x.txn.updatedAt.toISOString(),
        deletedAt: null,
      };
      const app = appName(x.app, x.event?.package ?? null);
      return {
        txn,
        title: titleOf(x.txn.merchantRaw, app),
        account: x.account ?? null,
        // a transfer's other side arrives with B11
        otherAccount: null,
        category: x.category ?? null,
        // a merchant rule's category arrives with B12
        fromRule: false,
        sourceLabel: SOURCE_WORDS[x.txn.source](app),
        // its template is still provisional: *New wording: right?* (D87)
        provisional: x.template === 'provisional',
        spending: spendingOf(x.txn),
        synced: true,
        // receipts (B15) and splits (B17) arrive with them
        receipt: null,
        split: null,
        bank: x.event
          ? {
              app: app ?? x.event.package,
              title: x.event.title ?? '',
              // the big text is the fuller wording where the app gives one (a notification's expanded view)
              text: x.event.bigText ? x.event.bigText : (x.event.text ?? ''),
            }
          : null,
        // the audit log's changes arrive with B13
        changes: [],
      };
    });
    if (!view) throw notFound();
    return c.json(view);
  });

  /** `skipped`: the notifications no template read and that showed no sign of a payment (§6.2), newest first. */
  r.get('/skipped', async (c) => {
    const me = c.var.person.id;
    const e = schema.bankEvents;
    const view: SkippedView = await c.var.db(async (db) => {
      const rows = await db
        .select({
          id: e.id,
          package: e.package,
          notifiedAt: e.notifiedAt,
          title: e.title,
          text: e.text,
          app: schema.captureApps.label,
        })
        .from(e)
        .leftJoin(schema.captureApps, appLabelOn(e.userId, e.package))
        .where(and(eq(e.userId, me), inArray(e.parseStatus, ['skipped', 'ignored'])))
        .orderBy(desc(e.notifiedAt), asc(e.id))
        .limit(200);
      return {
        events: rows.map((x) => ({
          id: x.id,
          app: x.app || x.package,
          at: x.notifiedAt.toISOString(),
          title: x.title ?? '',
          text: x.text ?? '',
        })),
      };
    });
    return c.json(view);
  });

  return r;
}
