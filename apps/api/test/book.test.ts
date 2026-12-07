import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { skeleton } from '@sen/core/templates';
import type { SyncEvent } from '@sen/core/sync';
import { createApp, type Deps } from '../src/app';
import { asPerson } from '../src/db';
import { LIMITS } from '../src/limits';
import { dedupeKey, eventId, readAndBook, rereadAfterTemplate, skeletonHash, templateId, txnId } from '@sen/db';

// The server reads and books (B09, docs/plans/B09-template-engine.md "From a read to a booking"), against the local
// Postgres (pnpm test:db): a sync books what its templates say, with the ids the phone derives; a re-read is
// idempotent; the mask check; the offline copy carries the templates; and no one reads another's.
const HOST = process.env.PGHOST ?? '127.0.0.1';
const url = (role: string) => `postgres://${role}@${HOST}:5432/sen_test`;
const owner = new pg.Pool({ connectionString: url('sen_owner'), max: 2 });
const appPool = new pg.Pool({ connectionString: url('app_user'), max: 10 });
const authPool = new pg.Pool({ connectionString: url('sen_auth'), max: 5 });
// sen is BIGINT: read it as a number, as the app does
pg.types.setTypeParser(pg.types.builtins.INT8, (v) => Number(v));

const relay = {
  on: true,
  hint: async () => undefined,
  pass: async () => null,
  wake: async () => undefined,
};
const codes = new Map<string, string>();
const deps: Deps = {
  env: {
    target: 'production',
    secret: 'k'.repeat(48),
    urls: { app_user: url('app_user'), sen_auth: url('sen_auth') },
    gmail: null,
    scheduler: 's'.repeat(40),
    relay: null,
    firebase: null,
  },
  app: appPool,
  auth: authPool,
  mailer: { sendCode: async (to, c) => void codes.set(to, c) },
  push: { on: true, send: async () => 1 },
  relay,
};
const { api } = createApp(deps);
const ORIGIN = 'https://sen.test';
const ON = { shell: true, capture: true, agent: true, splits: true, email: false, calendar: false, claims: false };
const TNG = 'my.com.tngdigital.ewallet';
const GRAB = 'com.grabtaxi.passenger';
/** 12:00 in Kuala Lumpur on 1 November 2026, as UTC. */
const NOON_KL = Date.UTC(2026, 10, 1, 4, 0, 0);

/** The wordings the golden file (the fixtures the engine's tests read) holds, by their key. */
interface GoldenTemplate {
  key: string;
  package: string;
  kind: string;
  ignoreReason: string | null;
  direction: string | null;
  status: string;
  title: string;
  text: string;
}
const golden = JSON.parse(readFileSync(new URL('../../../fixtures/parse/golden.json', import.meta.url), 'utf8')) as {
  templates: GoldenTemplate[];
};
const wording = (key: string) => {
  const t = golden.templates.find((x) => x.key === key);
  if (!t) throw new Error(`no golden template ${key}`);
  return t;
};

const created: string[] = [];
let n = 0;

interface Person {
  id: string;
  token: string;
  cookie: string;
}

async function person(): Promise<Person> {
  const id = randomUUID();
  const email = `book-${randomUUID()}@example.com`;
  created.push(id);
  await owner.query('insert into auth_user (id, name, email, email_verified) values ($1, $2, $3, true)', [
    id,
    'Book',
    email,
  ]);
  await owner.query('insert into user_access (user_id, is_admin, features) values ($1, false, $2)', [id, ON]);
  const s = await signIn(email);
  return { id, token: s.token, cookie: s.cookie };
}

async function signIn(email: string) {
  await call('/api/auth/email-otp/send-verification-otp', { body: { email, type: 'sign-in' } });
  const res = await api.request(`${ORIGIN}/api/auth/sign-in/email-otp`, {
    method: 'POST',
    headers: { origin: ORIGIN, 'content-type': 'application/json', 'x-forwarded-for': `10.9.1.${++n % 250}` },
    body: JSON.stringify({ email, otp: codes.get(email) }),
  });
  const pairs = res.headers.getSetCookie().map((c) => c.split(';')[0]!);
  const session = pairs.find((p) => p.split('=')[0]!.endsWith('better-auth.session_token'))!;
  return { cookie: pairs.join('; '), token: session.slice(session.indexOf('=') + 1) };
}

interface Init {
  method?: string;
  body?: unknown;
  cookie?: string;
  bearer?: string;
  origin?: string | null;
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- a test reads whatever JSON came back
async function call(path: string, init: Init = {}): Promise<{ status: number; body: Record<string, any> | null }> {
  const res = await api.request(`${ORIGIN}${path}`, {
    method: init.method ?? (init.body !== undefined ? 'POST' : 'GET'),
    headers: {
      ...(init.origin === null ? {} : { origin: init.origin ?? ORIGIN }),
      'x-forwarded-for': `10.9.0.${++n % 250}`,
      ...(init.body !== undefined ? { 'content-type': 'application/json' } : {}),
      ...(init.cookie ? { cookie: init.cookie } : {}),
      ...(init.bearer ? { authorization: `Bearer ${init.bearer}` } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, body: text ? (JSON.parse(text) as Record<string, unknown>) : null };
}

/** The phone's sync, as the shell sends it. */
const sync = (p: Person, body: unknown) => call('/api/sync', { body, bearer: p.token, origin: null });

/** A notification the phone captured, its text as the listener stored it: the id and key are of that text. */
function notification(
  userId: string,
  pkg: string,
  title: string,
  text: string,
  bigText: string | null = null,
): SyncEvent {
  n++;
  const when = NOON_KL + n * 1000;
  const notificationKey = `0|${pkg}|${n}|null|10123`;
  const key = dedupeKey(pkg, notificationKey, when, title, text, bigText);
  return {
    id: eventId(userId, key),
    package: pkg,
    channelId: 'payments',
    notificationKey,
    postedAt: new Date(when + 50).toISOString(),
    notifiedAt: new Date(when).toISOString(),
    title,
    text,
    bigText,
    maybeOtp: false,
    dedupeKey: key,
  };
}

/** The same notification, when the listener had masked it (D119): its id and key are of the masked text. */
const mask = (s: string) => s.replace(/\p{Nd}/gu, '•');
function maskedNotification(userId: string, pkg: string, title: string, text: string): SyncEvent {
  const e = notification(userId, pkg, title, text);
  const masked = { title: mask(title), text: mask(text), bigText: null };
  const key = dedupeKey(pkg, e.notificationKey, Date.parse(e.notifiedAt), masked.title, masked.text, null);
  return { ...e, id: eventId(userId, key), dedupeKey: key, masked };
}

/** A fixture template, as B10's drafting would write it for this person. */
async function addTemplate(userId: string, key: string, status?: string, accountId: string | null = null) {
  const g = wording(key);
  const hash = skeletonHash(skeleton(g.title, g.text));
  const id = templateId(userId, g.package, hash);
  const s = status ?? g.status;
  await owner.query(
    `insert into parse_templates (id, user_id, package, kind, ignore_reason, direction, title_template, text_template,
       skeleton_hash, account_id, status, confirmed_at)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
    [
      id,
      userId,
      g.package,
      g.kind,
      g.ignoreReason,
      g.direction,
      g.title,
      g.text,
      hash,
      accountId,
      s,
      s === 'active' ? new Date() : null,
    ],
  );
  return id;
}

async function tngAccount(userId: string) {
  const id = randomUUID();
  await owner.query(
    `insert into accounts (id, user_id, name, kind, notifier_package, notifier_label, opening_balance, opening_at)
     values ($1, $2, 'TNG eWallet', 'tracked', $3, 'TNG eWallet', 0, now())`,
    [id, userId, TNG],
  );
  return id;
}

/** Runs a read as the person, under RLS, the way the API's sync does. */
const readAs = (p: Person, scope: Parameters<typeof readAndBook>[2]) =>
  asPerson(appPool, p.id, (db) => readAndBook(db, p.id, scope));

const eventRows = (userId: string) =>
  owner.query('select * from bank_events where user_id = $1 order by id', [userId]).then((r) => r.rows);
const txnRows = (userId: string) =>
  owner.query('select * from transactions where user_id = $1 order by id', [userId]).then((r) => r.rows);

beforeAll(async () => {
  for (const k of [
    'codesPerEmail',
    'codesPerEmailDay',
    'codesPerIpDay',
    'codesPerDay',
    'codesPerIp',
    'lookupsPerIp',
  ] as const)
    LIMITS[k].max = 1000;
});

afterAll(async () => {
  if (created.length) await owner.query('delete from auth_user where id = any($1)', [created]);
  await Promise.all([owner.end(), appPool.end(), authPool.end()]);
});

describe('a sync books what the notification says', () => {
  it('a TNG payment with a template books a spend, with the id the phone derives and the TNG account', async () => {
    const p = await person();
    const account = await tngAccount(p.id);
    const tpl = await addTemplate(p.id, 'tng-duitnow-out');
    const e = notification(
      p.id,
      TNG,
      'DuitNow Transfer is successful!',
      'You have successfully transferred RM 18.00 to AINA BINTI RAHIM.',
    );

    const r = await sync(p, { events: [e] });
    expect(r.status).toBe(200);
    expect(r.body?.synced.events).toEqual([e.id]);

    const [ev] = await eventRows(p.id);
    expect(ev).toMatchObject({ id: e.id, parse_status: 'parsed', parsed_by: tpl });
    const txns = await txnRows(p.id);
    expect(txns).toHaveLength(1);
    expect(txns[0]).toMatchObject({
      id: txnId(e.id, 0),
      account_id: account,
      bank_event_id: e.id,
      direction: 'out',
      amount: 1800,
      currency: 'MYR',
      kind: 'spend',
      merchant_raw: 'AINA BINTI RAHIM',
      source: 'notification',
      status: 'needs_attention',
      deleted_at: null,
    });
    expect(new Date(txns[0].occurred_at).toISOString()).toBe(e.notifiedAt);
  });

  it('a notification with no amount is skipped; one with an amount and no template waits, and books nothing', async () => {
    const p = await person();
    const welcome = notification(p.id, TNG, 'Account verified', 'Your account is verified.');
    const unknown = notification(p.id, TNG, 'Payment', 'RM9.90 paid at a stall.');
    await sync(p, { events: [welcome, unknown] });

    const rows = await eventRows(p.id);
    expect(rows.find((r) => r.id === welcome.id)?.parse_status).toBe('skipped');
    expect(rows.find((r) => r.id === unknown.id)?.parse_status).toBe('unparsed');
    expect(await txnRows(p.id)).toEqual([]);
  });

  it('an ignore template’s notification is ignored, and a hold is parsed; neither books a transaction', async () => {
    const p = await person();
    await tngAccount(p.id);
    const cashIn = await addTemplate(p.id, 'tng-go-cash-in');
    await addTemplate(p.id, 'grab-hold');
    const ignored = notification(
      p.id,
      TNG,
      'Cash In Successful',
      'You have successfully cashed in RM25.00 into your GO+ account.',
    );
    const hold = notification(
      p.id,
      GRAB,
      'RM12.40 is currently on hold',
      "You'll only be charged the final amount once the service is complete. Any unused amount will be returned to your payment method.",
    );
    await sync(p, { events: [ignored, hold] });

    const rows = await eventRows(p.id);
    expect(rows.find((r) => r.id === ignored.id)).toMatchObject({ parse_status: 'ignored', parsed_by: cashIn });
    expect(rows.find((r) => r.id === hold.id)?.parse_status).toBe('parsed');
    expect(await txnRows(p.id)).toEqual([]);
  });

  it('a template that won’t compile is left out, and the others still read', async () => {
    const p = await person();
    await tngAccount(p.id);
    await owner.query(
      `insert into parse_templates (id, user_id, package, kind, title_template, text_template, skeleton_hash, status)
       values ($1, $2, $3, 'out', '{nonsense} x', 'RM{amount}', $4, 'active')`,
      [randomUUID(), p.id, TNG, 'a'.repeat(64)],
    );
    const tpl = await addTemplate(p.id, 'tng-duitnow-out');
    const e = notification(
      p.id,
      TNG,
      'DuitNow Transfer is successful!',
      'You have successfully transferred RM 18.00 to AINA BINTI RAHIM.',
    );
    await sync(p, { events: [e] });
    expect((await eventRows(p.id))[0]).toMatchObject({ parse_status: 'parsed', parsed_by: tpl });
  });
});

describe('a re-read is idempotent (Done-when 4)', () => {
  it('reading the same events twice, and posting the same batch again, changes no row after the first read', async () => {
    const p = await person();
    await tngAccount(p.id);
    const batch = [
      notification(
        p.id,
        TNG,
        'DuitNow Transfer is successful!',
        'You have successfully transferred RM 18.00 to AINA BINTI RAHIM.',
      ),
      notification(
        p.id,
        TNG,
        'You’ve received money!',
        'AINA BINTI RAHIM has transferred RM 40.00 to you. Tap here to check the transaction details.',
      ),
      notification(p.id, TNG, 'Account verified', 'Your account is verified.'),
      notification(p.id, TNG, 'Payment', 'RM9.90 paid at a stall.'),
    ];
    await sync(p, { events: batch });
    await addTemplate(p.id, 'tng-duitnow-out');
    await addTemplate(p.id, 'tng-money-in');

    const first = await readAs(p, { all: true });
    expect(first).toEqual({ parsed: 2, ignored: 0, skipped: 1, unparsed: 1, booked: 2 });
    const afterFirst = { events: await eventRows(p.id), txns: await txnRows(p.id) };
    expect(afterFirst.txns).toHaveLength(2);

    const second = await readAs(p, { all: true });
    expect(second.booked).toBe(0);
    expect(await eventRows(p.id)).toEqual(afterFirst.events);
    expect(await txnRows(p.id)).toEqual(afterFirst.txns);

    await sync(p, { events: batch });
    expect(await eventRows(p.id)).toEqual(afterFirst.events);
    expect(await txnRows(p.id)).toEqual(afterFirst.txns);
  });
});

describe('a re-read after a template arrives', () => {
  it('books the events synced before it, with the id the phone would derive', async () => {
    const p = await person();
    await tngAccount(p.id);
    const e = notification(
      p.id,
      TNG,
      'DuitNow Transfer is successful!',
      'You have successfully transferred RM 18.00 to AINA BINTI RAHIM.',
    );
    await sync(p, { events: [e] });
    expect((await eventRows(p.id))[0]).toMatchObject({ parse_status: 'unparsed', parsed_by: null });
    expect(await txnRows(p.id)).toEqual([]);

    const tpl = await addTemplate(p.id, 'tng-duitnow-out');
    const counts = await asPerson(appPool, p.id, (db) => rereadAfterTemplate(db, p.id, TNG));
    expect(counts).toMatchObject({ booked: 1, parsed: 1 });
    expect((await eventRows(p.id))[0]).toMatchObject({ parse_status: 'parsed', parsed_by: tpl });
    expect((await txnRows(p.id))[0]).toMatchObject({ id: txnId(e.id, 0), amount: 1800 });
  });
});

describe('the mask check (D119)', () => {
  it('a true mask is accepted, the stored text is the unmasked one, and the book reads its amount', async () => {
    const p = await person();
    await tngAccount(p.id);
    await addTemplate(p.id, 'tng-duitnow-out');
    const e = maskedNotification(
      p.id,
      TNG,
      'DuitNow Transfer is successful!',
      'You have successfully transferred RM 18.00 to AINA BINTI RAHIM.',
    );
    const r = await sync(p, { events: [e] });
    expect(r.body?.synced.events).toEqual([e.id]);
    expect(r.body?.refused.events).toEqual([]);

    const [row] = await eventRows(p.id);
    expect(row.text).toBe('You have successfully transferred RM 18.00 to AINA BINTI RAHIM.');
    expect(row.text).not.toContain('•');
    expect((await txnRows(p.id))[0]).toMatchObject({ amount: 1800 });
  });

  it('a mask that changes a letter is refused, and nothing is stored', async () => {
    const p = await person();
    const e = maskedNotification(
      p.id,
      TNG,
      'DuitNow Transfer is successful!',
      'You have successfully transferred RM 18.00 to LIM KAH HOE.',
    );
    const bad = { ...e, masked: { ...e.masked!, text: e.masked!.text!.replace('LIM', 'LIN') } };
    const r = await sync(p, { events: [bad] });
    expect(r.body?.refused.events).toEqual([{ id: bad.id, reason: 'mask' }]);
    expect(r.body?.synced.events).toEqual([]);
    expect(await eventRows(p.id)).toEqual([]);
  });

  it('a dedupe key of the unmasked text is refused, though the mask is true', async () => {
    const p = await person();
    const stored = notification(
      p.id,
      TNG,
      'DuitNow Transfer is successful!',
      'You have successfully transferred RM 18.00 to LIM KAH HOE.',
    );
    const masked = { title: stored.title, text: mask(stored.text!), bigText: null };
    const r = await sync(p, { events: [{ ...stored, masked }] });
    expect(r.body?.refused.events).toEqual([{ id: stored.id, reason: 'dedupe_key' }]);
    expect(await eventRows(p.id)).toEqual([]);
  });
});

describe('the rows are each person’s own', () => {
  it('another person’s re-read sees no template or event of theirs, and books none of them', async () => {
    const a = await person();
    const b = await person();
    await tngAccount(a.id);
    const tpl = await addTemplate(a.id, 'tng-duitnow-out');
    const aEvent = notification(
      a.id,
      TNG,
      'DuitNow Transfer is successful!',
      'You have successfully transferred RM 18.00 to AINA BINTI RAHIM.',
    );
    await sync(a, { events: [aEvent] });
    const bEvent = notification(
      b.id,
      TNG,
      'DuitNow Transfer is successful!',
      'You have successfully transferred RM 18.00 to AINA BINTI RAHIM.',
    );
    await sync(b, { events: [bEvent] });
    expect((await eventRows(a.id))[0]).toMatchObject({ parse_status: 'parsed', parsed_by: tpl });

    // B has no template: the same wording as A's stays unparsed for B
    expect(await readAs(b, { all: true })).toMatchObject({ booked: 0, parsed: 0, unparsed: 1 });
    // and B can’t reach A’s event by its id
    expect(await readAs(b, { eventIds: [aEvent.id] })).toEqual({
      parsed: 0,
      ignored: 0,
      skipped: 0,
      unparsed: 0,
      booked: 0,
    });
    expect(await readAs(b, { package: TNG })).toMatchObject({ booked: 0 });
    expect((await eventRows(a.id))[0]).toMatchObject({ parse_status: 'parsed', parsed_by: tpl });
    expect((await eventRows(b.id))[0]).toMatchObject({ parse_status: 'unparsed', parsed_by: null });
    expect(await txnRows(b.id)).toEqual([]);
  });
});

describe('the offline copy carries the templates', () => {
  it('GET /sync/changes brings them with their versions, rejected ones too, and nothing again from the last version', async () => {
    const p = await person();
    await addTemplate(p.id, 'tng-duitnow-out');
    await addTemplate(p.id, 'tng-go-cash-in');
    await addTemplate(p.id, 'rejected-catchall');

    const first = await call('/api/sync/changes?since=0', { bearer: p.token, origin: null });
    expect(first.status).toBe(200);
    const templates = first.body?.templates as { package: string; status: string; version: number; title: string }[];
    expect(templates.map((t) => t.status).sort()).toEqual(['active', 'active', 'rejected']);
    expect(templates.every((t) => t.package === TNG && Number.isInteger(t.version))).toBe(true);
    expect(templates.find((t) => t.status === 'rejected')?.title).toBe('{any}');

    const top = first.body?.version as number;
    const again = await call(`/api/sync/changes?since=${top}`, { bearer: p.token, origin: null });
    expect(again.body).toMatchObject({ templates: [], more: false, version: top });
  });

  it('are nobody else’s to read', async () => {
    const a = await person();
    const b = await person();
    await addTemplate(a.id, 'tng-duitnow-out');
    const r = await call('/api/sync/changes?since=0', { bearer: b.token, origin: null });
    expect(r.body?.templates).toEqual([]);
  });
});
