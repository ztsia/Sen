import { and, asc, eq, inArray, ne } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import {
  body,
  book,
  compile,
  hasAmount,
  pick,
  type Account,
  type AccountName,
  type Compiled,
  type EngineEvent,
  type Template,
} from '@sen/core/templates';
import * as schema from './schema';
import { txnId } from './ids';

/**
 * The read-and-book step (B09, docs/plans/B09-template-engine.md "From a read to a booking"): the server reads a
 * person's notifications with their templates and books the payments, with the same ids the phone derives. The
 * API passes its own drizzle handle (`c.var.db`), so every query runs as the person under RLS; the seed passes
 * one over its own client. Idempotent: an event that's already parsed, ignored or dismissed is never touched, and
 * a transaction is inserted once (`ON CONFLICT DO NOTHING`), so a second run books nothing and changes nothing.
 */
export type BookDb = NodePgDatabase<typeof schema>;

/** Which events to read: the ones a sync just took, every event one app holds, or all of them. */
export type BookScope = { eventIds: string[] } | { package: string } | { all: true };

/**
 * What one run did. Each count is over the events in scope that were still `unparsed` or `skipped` when it began
 * (the rest are never touched and never counted): `parsed`, `ignored`, `skipped` and `unparsed` are the status each
 * ended with, so they sum to the events examined. `booked` is the transactions this run inserted.
 */
export interface BookCounts {
  parsed: number;
  ignored: number;
  skipped: number;
  unparsed: number;
  booked: number;
}

type EventRow = typeof schema.bankEvents.$inferSelect;

/**
 * Reads the person's events in scope with their templates and books what each read says. A template that won't
 * compile is left out, never a crash: its wording reads nothing, as a rejected one does.
 */
export async function readAndBook(db: BookDb, userId: string, scope: BookScope): Promise<BookCounts> {
  const counts: BookCounts = { parsed: 0, ignored: 0, skipped: 0, unparsed: 0, booked: 0 };
  if ('eventIds' in scope && scope.eventIds.length === 0) return counts;

  const e = schema.bankEvents;
  const inScope =
    'eventIds' in scope ? inArray(e.id, scope.eventIds) : 'package' in scope ? eq(e.package, scope.package) : undefined;
  const events = await db
    .select()
    .from(e)
    .where(and(eq(e.userId, userId), inArray(e.parseStatus, ['unparsed', 'skipped']), inScope))
    .orderBy(asc(e.notifiedAt), asc(e.id));
  if (events.length === 0) return counts;

  const t = schema.parseTemplates;
  const compiled = (
    await db
      .select()
      .from(t)
      .where(and(eq(t.userId, userId), ne(t.status, 'rejected')))
  ).flatMap((row): Compiled[] => {
    try {
      return [compile(toTemplate(row))];
    } catch {
      return [];
    }
  });

  const accountRows = await db
    .select({
      id: schema.accounts.id,
      notifierPackage: schema.accounts.notifierPackage,
      archivedAt: schema.accounts.archivedAt,
    })
    .from(schema.accounts)
    .where(eq(schema.accounts.userId, userId));
  const accounts: Account[] = accountRows.map((a) => ({
    id: a.id,
    notifierPackage: a.notifierPackage,
    archived: a.archivedAt !== null,
  }));
  const names: AccountName[] = await db
    .select({
      package: schema.accountNames.package,
      label: schema.accountNames.label,
      accountId: schema.accountNames.accountId,
    })
    .from(schema.accountNames)
    .where(eq(schema.accountNames.userId, userId));

  for (const row of events) {
    const ev = toEvent(row);
    const hit = pick(compiled, ev);
    if (hit === null) {
      // no template reads it: skipped when there's no amount to read, otherwise it waits for drafting (B10)
      const status = hasAmount(ev.title, body(ev)) ? 'unparsed' : 'skipped';
      if (status !== row.parseStatus)
        await db
          .update(e)
          .set({ parseStatus: status })
          .where(and(eq(e.userId, userId), eq(e.id, row.id)));
      counts[status]++;
      continue;
    }

    const booking = book(hit.template, hit.result, ev, accounts, names, txnId);
    if (booking.txn) {
      const x = booking.txn;
      const inserted = await db
        .insert(schema.transactions)
        .values({
          id: x.id,
          userId,
          accountId: x.accountId,
          bankEventId: row.id,
          occurredAt: new Date(x.occurredAt),
          direction: x.direction,
          amount: x.amount,
          currency: 'MYR',
          kind: x.kind,
          merchantRaw: x.merchantRaw,
          source: 'notification',
          status: x.status,
        })
        .onConflictDoNothing({ target: [schema.transactions.userId, schema.transactions.id] })
        .returning({ id: schema.transactions.id });
      counts.booked += inserted.length;
    }
    await db
      .update(e)
      .set({ parseStatus: booking.eventStatus, parsedBy: booking.templateId, parsed: { ...hit.result } })
      .where(and(eq(e.userId, userId), eq(e.id, row.id), inArray(e.parseStatus, ['unparsed', 'skipped'])));
    counts[booking.eventStatus]++;
  }
  return counts;
}

/**
 * Re-reads one app's events after its templates change (B09's re-read; B10's drafting calls it too): a template
 * arrived, or its status changed, so the person's unparsed events of that app may now book.
 */
export function rereadAfterTemplate(db: BookDb, userId: string, pkg: string): Promise<BookCounts> {
  return readAndBook(db, userId, { package: pkg });
}

function toTemplate(row: typeof schema.parseTemplates.$inferSelect): Template {
  return {
    id: row.id,
    package: row.package,
    kind: row.kind,
    ignoreReason: row.ignoreReason,
    direction: row.direction,
    accountId: row.accountId,
    status: row.status,
    title: row.titleTemplate,
    text: row.textTemplate,
  };
}

function toEvent(row: EventRow): EngineEvent {
  return {
    id: row.id,
    package: row.package,
    title: row.title,
    text: row.text,
    bigText: row.bigText,
    when: row.notifiedAt.getTime(),
  };
}
