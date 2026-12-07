import { randomBytes, randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { PaymentsView, SkippedView, TxnView } from '@sen/core/views';
import { skeleton } from '@sen/core/templates';
import { klDay } from '@sen/core/cycles';
import { createApp, type Deps } from '../src/app';
import { LIMITS } from '../src/limits';
import { skeletonHash } from '@sen/db';

// The payments' reads (B09, screens.md `payments`, `txn`, `skipped`), against the local Postgres (pnpm test:db):
// each answer is its view's shape, the filters and the default cycle, a deleted payment is not there, and no
// one reads another's rows. The rows are written straight to the tables, so each test says exactly what's there.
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
const TNG = 'my.com.tngdigital.ewallet';
const GRAB = 'com.grabtaxi.passenger';
const ON = { shell: true, capture: true, agent: true, splits: true, email: false, calendar: false, claims: false };
const OFF = { ...ON, capture: false };

const created: string[] = [];
let n = 0;

interface Person {
  id: string;
  token: string;
  cookie: string;
}

async function person(features = ON): Promise<Person> {
  const id = randomUUID();
  const email = `payments-${randomUUID()}@example.com`;
  created.push(id);
  await owner.query('insert into auth_user (id, name, email, email_verified) values ($1, $2, $3, true)', [
    id,
    'Pay',
    email,
  ]);
  await owner.query('insert into user_access (user_id, is_admin, features) values ($1, false, $2)', [id, features]);
  const s = await signIn(email);
  return { id, token: s.token, cookie: s.cookie };
}

async function signIn(email: string) {
  await call('/api/auth/email-otp/send-verification-otp', { body: { email, type: 'sign-in' } });
  const res = await api.request(`${ORIGIN}/api/auth/sign-in/email-otp`, {
    method: 'POST',
    headers: { origin: ORIGIN, 'content-type': 'application/json', 'x-forwarded-for': `10.9.2.${++n % 250}` },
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
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- a test reads whatever JSON came back
async function call(path: string, init: Init = {}): Promise<{ status: number; body: Record<string, any> | null }> {
  const res = await api.request(`${ORIGIN}${path}`, {
    method: init.method ?? (init.body !== undefined ? 'POST' : 'GET'),
    headers: {
      origin: ORIGIN,
      'x-forwarded-for': `10.9.3.${++n % 250}`,
      ...(init.body !== undefined ? { 'content-type': 'application/json' } : {}),
      ...(init.cookie ? { cookie: init.cookie } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, body: text ? (JSON.parse(text) as Record<string, unknown>) : null };
}

const hex = () => randomBytes(32).toString('hex');
/** An instant `days` days before now. */
const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);

/** A row of bank_events, written as the listener would have stored it. */
async function event(
  userId: string,
  pkg: string,
  o: {
    title?: string | null;
    text?: string | null;
    bigText?: string | null;
    status: string;
    at?: Date;
    parsedBy?: string;
  },
): Promise<string> {
  const id = randomUUID();
  const at = o.at ?? new Date();
  await owner.query(
    `insert into bank_events (id, user_id, package, notification_key, posted_at, notified_at, title, text, big_text,
       dedupe_key, parse_status, parsed_by)
     values ($1, $2, $3, $4, $5, $5, $6, $7, $8, $9, $10, $11)`,
    [
      id,
      userId,
      pkg,
      `0|${pkg}|${++n}|null|10123`,
      at,
      o.title ?? null,
      o.text ?? null,
      o.bigText ?? null,
      hex(),
      o.status,
      o.parsedBy ?? null,
    ],
  );
  return id;
}

/** A tracked account; one fed by an app has that app's package and label, as an account must (D86). */
async function account(userId: string, name: string, pkg: string | null): Promise<string> {
  const id = randomUUID();
  await owner.query(
    `insert into accounts (id, user_id, name, kind, notifier_package, notifier_label, opening_balance, opening_at)
     values ($1, $2, $3, 'tracked', $4, $5, 0, now() - interval '400 days')`,
    [id, userId, name, pkg, pkg ? name : null],
  );
  return id;
}

async function category(userId: string, name: string, kind: 'spend' | 'income' = 'spend'): Promise<string> {
  const id = randomUUID();
  await owner.query(`insert into categories (id, user_id, name, kind) values ($1, $2, $3, $4)`, [
    id,
    userId,
    name,
    kind,
  ]);
  return id;
}

async function app(userId: string, pkg: string, label: string) {
  await owner.query(
    `insert into capture_apps (id, user_id, package, label, chosen_at) values (gen_random_uuid(), $1, $2, $3, now())`,
    [userId, pkg, label],
  );
}

interface TxnFields {
  account?: string | null;
  category?: string | null;
  merchant?: string | null;
  kind?: 'spend' | 'income';
  amount?: number;
  myShare?: number | null;
  at?: Date;
  event?: string | null;
  status?: 'needs_attention' | 'done';
  source?: 'notification' | 'manual';
  deleted?: boolean;
}
async function txn(userId: string, o: TxnFields = {}): Promise<string> {
  const id = randomUUID();
  const kind = o.kind ?? 'spend';
  await owner.query(
    `insert into transactions (id, user_id, account_id, bank_event_id, occurred_at, direction, amount, kind,
       merchant_raw, category_id, my_share, source, status, deleted_at)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
    [
      id,
      userId,
      o.account ?? null,
      o.event ?? null,
      o.at ?? new Date(),
      kind === 'income' ? 'in' : 'out',
      o.amount ?? 2500,
      kind,
      o.merchant === undefined ? 'AINA BINTI RAHIM' : o.merchant,
      o.category ?? null,
      o.myShare ?? null,
      o.source ?? 'notification',
      o.status ?? 'needs_attention',
      o.deleted ? new Date() : null,
    ],
  );
  return id;
}

/** The read as the person, with the query as given. */
const get = (p: Person, path: string) => call(path, { cookie: p.cookie });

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

describe('payments', () => {
  it('lists the payments in the view’s shape, newest first, with the spending and the review mark', async () => {
    const p = await person();
    const acc = await account(p.id, 'TNG eWallet', TNG);
    const food = await category(p.id, 'Food');
    const older = await txn(p.id, { account: acc, category: food, at: daysAgo(2), amount: 1800, myShare: 900 });
    const newer = await txn(p.id, {
      account: acc,
      amount: 4000,
      kind: 'income',
      merchant: 'AINA BINTI RAHIM',
      status: 'done',
    });

    const r = await get(p, '/api/payments?cycle=all');
    expect(r.status).toBe(200);
    const view = PaymentsView.parse(r.body);
    expect(view.rows.map((x) => x.id)).toEqual([newer, older]);
    expect(view.rows[1]).toMatchObject({
      title: 'AINA BINTI RAHIM',
      category: 'Food',
      account: 'TNG eWallet',
      direction: 'out',
      kind: 'spend',
      amount: 1800,
      spending: 900,
      marks: ['review'],
      note: null,
    });
    // money in adds nothing to spending, and a booked payment that's done has no mark
    expect(view.rows[0]).toMatchObject({
      kind: 'income',
      direction: 'in',
      amount: 4000,
      spending: 0,
      marks: [],
      category: null,
    });
  });

  it('titles a payment with no merchant by its app’s label, then by Payment', async () => {
    const p = await person();
    await app(p.id, TNG, 'TNG eWallet');
    const ev = await event(p.id, TNG, { status: 'parsed', text: 'x' });
    const named = await txn(p.id, { merchant: null, event: ev });
    const bare = await txn(p.id, { merchant: null, source: 'manual' });
    const rows = PaymentsView.parse((await get(p, '/api/payments?cycle=all')).body).rows;
    expect(rows.find((x) => x.id === named)?.title).toBe('TNG eWallet');
    expect(rows.find((x) => x.id === bare)?.title).toBe('Payment');
  });

  it('shows the current cycle by default, the cycle a day names, and every cycle for all', async () => {
    const p = await person(OFF);
    await txn(p.id, { merchant: 'THIS MONTH', at: new Date() });
    await txn(p.id, { merchant: 'LAST QUARTER', at: daysAgo(90) });
    const titles = async (path: string) => PaymentsView.parse((await get(p, path)).body).rows.map((x) => x.title);

    expect(await titles('/api/payments')).toEqual(['THIS MONTH']);
    expect(await titles('/api/payments?cycle=all')).toEqual(['THIS MONTH', 'LAST QUARTER']);
    // any day in the cycle names it: the first day of the old payment’s month
    const monthStart = `${klDay(daysAgo(90)).slice(0, 8)}01`;
    const inMonth = await titles(`/api/payments?cycle=${monthStart}`);
    expect(inMonth).toContain('LAST QUARTER');
    expect(inMonth).not.toContain('THIS MONTH');
  });

  it('filters by a case-insensitive part of the merchant, and treats its characters as text', async () => {
    const p = await person();
    await txn(p.id, { merchant: 'GrabFood Sunway' });
    await txn(p.id, { merchant: 'Kopitiam 100%' });
    await txn(p.id, { merchant: 'Ryt Bank' });
    const titles = async (q: string) =>
      PaymentsView.parse((await get(p, `/api/payments?cycle=all&q=${encodeURIComponent(q)}`)).body).rows.map(
        (x) => x.title,
      );

    expect(await titles('grabfood')).toEqual(['GrabFood Sunway']);
    expect(await titles('  SUNWAY ')).toEqual(['GrabFood Sunway']);
    // a `%` is a `%`, not a pattern that matches everything
    expect(await titles('%')).toEqual(['Kopitiam 100%']);
    expect(await titles('zzz')).toEqual([]);
  });

  it('filters by account and by category, and only by the person’s own', async () => {
    const p = await person();
    const tng = await account(p.id, 'TNG eWallet', TNG);
    const ryt = await account(p.id, 'Ryt Bank', 'my.rytbank.app');
    const food = await category(p.id, 'Food');
    const fuel = await category(p.id, 'Fuel');
    const a = await txn(p.id, { account: tng, category: food, merchant: 'A' });
    await txn(p.id, { account: ryt, category: fuel, merchant: 'B' });
    const ids = async (qs: string) =>
      PaymentsView.parse((await get(p, `/api/payments?cycle=all&${qs}`)).body).rows.map((x) => x.id);

    expect(await ids(`accountId=${tng}`)).toEqual([a]);
    expect(await ids(`categoryId=${fuel}`)).toHaveLength(1);
    expect(await ids(`categoryId=${randomUUID()}`)).toEqual([]);
  });

  it('leaves out a deleted payment, and a shared filter is accepted and ignored until B13', async () => {
    const p = await person();
    const live = await txn(p.id, { merchant: 'LIVE' });
    await txn(p.id, { merchant: 'GONE', deleted: true });
    const rows = PaymentsView.parse((await get(p, '/api/payments?cycle=all&shared=true')).body).rows;
    expect(rows.map((x) => x.id)).toEqual([live]);
  });

  it('refuses a malformed filter with the field it’s about', async () => {
    const p = await person();
    const r = await get(p, '/api/payments?cycle=next-month');
    expect(r.status).toBe(400);
    expect(r.body).toMatchObject({ code: 'invalid', field: 'cycle' });
  });
});

describe('txn', () => {
  it('shows a notification’s payment with what its bank said, and where it came from', async () => {
    const p = await person();
    const acc = await account(p.id, 'TNG eWallet', TNG);
    await app(p.id, TNG, 'TNG eWallet');
    const tpl = randomUUID();
    await owner.query(
      `insert into parse_templates (id, user_id, package, kind, title_template, text_template, skeleton_hash, status)
       values ($1, $2, $3, 'out', 'DuitNow', 'RM {amount}', $4, 'provisional')`,
      [tpl, p.id, TNG, skeletonHash(skeleton('DuitNow', 'RM {amount}'))],
    );
    const ev = await event(p.id, TNG, {
      title: 'DuitNow Transfer is successful!',
      text: 'You have successfully transferred RM 25.00 to AINA BINTI RAHIM.',
      status: 'parsed',
      parsedBy: tpl,
    });
    const id = await txn(p.id, { account: acc, event: ev, amount: 2500 });

    const r = await get(p, `/api/txn/${id}`);
    expect(r.status).toBe(200);
    const view = TxnView.parse(r.body);
    expect(view).toMatchObject({
      title: 'AINA BINTI RAHIM',
      account: 'TNG eWallet',
      otherAccount: null,
      category: null,
      fromRule: false,
      sourceLabel: "From TNG eWallet's notification",
      provisional: true,
      spending: 2500,
      synced: true,
      receipt: null,
      split: null,
      changes: [],
      bank: {
        app: 'TNG eWallet',
        title: 'DuitNow Transfer is successful!',
        text: 'You have successfully transferred RM 25.00 to AINA BINTI RAHIM.',
      },
    });
    expect(view.txn).toMatchObject({
      id,
      amount: 2500,
      kind: 'spend',
      source: 'notification',
      note: null,
      noReceipt: false,
      deletedAt: null,
    });
  });

  it('shows the big text where the app gives one, and no bank block where there is no notification', async () => {
    const p = await person();
    const ev = await event(p.id, GRAB, {
      title: 'Receipt',
      text: 'short',
      bigText: 'the long wording',
      status: 'parsed',
    });
    const withBig = await txn(p.id, { event: ev, merchant: 'GrabFood' });
    const manual = await txn(p.id, { source: 'manual', merchant: 'Market' });

    const big = TxnView.parse((await get(p, `/api/txn/${withBig}`)).body);
    expect(big.bank?.text).toBe('the long wording');
    expect(big.bank?.app).toBe(GRAB);
    const hand = TxnView.parse((await get(p, `/api/txn/${manual}`)).body);
    expect(hand.bank).toBeNull();
    expect(hand.sourceLabel).toBe('Added by you');
  });

  it('is not there for a deleted payment, a payment of someone else’s, or an id that isn’t one', async () => {
    const a = await person();
    const b = await person();
    const theirs = await txn(a.id, { merchant: 'PRIVATE' });
    const gone = await txn(b.id, { merchant: 'GONE', deleted: true });

    expect((await get(b, `/api/txn/${theirs}`)).status).toBe(404);
    expect((await get(a, `/api/txn/${theirs}`)).status).toBe(200);
    expect((await get(b, `/api/txn/${gone}`)).status).toBe(404);
    expect((await get(b, '/api/txn/not-an-id')).status).toBe(404);
  });

  it('lists no one else’s payments either', async () => {
    const a = await person();
    const b = await person();
    await txn(a.id, { merchant: 'A ONLY' });
    const mine = await txn(b.id, { merchant: 'B ONLY' });
    const rows = PaymentsView.parse((await get(b, '/api/payments?cycle=all')).body).rows;
    expect(rows.map((x) => x.id)).toEqual([mine]);
  });
});

describe('skipped', () => {
  it('lists the skipped and the ignored notifications, newest first, and nothing else', async () => {
    const p = await person();
    const older = await event(p.id, TNG, {
      title: 'Security alert',
      text: 'PIN changed',
      status: 'skipped',
      at: daysAgo(1),
    });
    const newer = await event(p.id, GRAB, {
      title: 'Collected your food?',
      text: 'Let the host know',
      status: 'ignored',
    });
    await event(p.id, TNG, { title: 'Payment', text: 'RM9.90 paid', status: 'unparsed' });
    await event(p.id, TNG, { title: 'Paid', text: 'RM1.00', status: 'parsed' });
    await event(p.id, TNG, { title: 'Dismissed', text: 'nothing', status: 'dismissed' });
    await app(p.id, GRAB, 'Grab');

    const view = SkippedView.parse((await get(p, '/api/skipped')).body);
    expect(view.events.map((e) => e.id)).toEqual([newer, older]);
    expect(view.events[0]).toMatchObject({ app: 'Grab', title: 'Collected your food?', text: 'Let the host know' });
    // no capture choice for TNG, so its package stands in for the name
    expect(view.events[1]).toMatchObject({ app: TNG, title: 'Security alert', text: 'PIN changed' });
  });

  it('answers at most 200, and never someone else’s', async () => {
    const p = await person();
    const other = await person();
    await owner.query(
      `insert into bank_events (id, user_id, package, notification_key, posted_at, notified_at, title, text, dedupe_key, parse_status)
       select gen_random_uuid(), $1, $2, '0|x|' || g || '|null|1', now(), now() - (g || ' minutes')::interval, 'Security alert', 'x',
              encode(sha256(convert_to(gen_random_uuid()::text, 'UTF8')), 'hex'), 'skipped'
       from generate_series(1, 210) g`,
      [p.id, TNG],
    );
    await event(other.id, TNG, { title: 'Theirs', text: 'not yours', status: 'skipped' });
    const view = SkippedView.parse((await get(p, '/api/skipped')).body);
    expect(view.events).toHaveLength(200);
    expect(view.events.some((e) => e.title === 'Theirs')).toBe(false);
  });
});
