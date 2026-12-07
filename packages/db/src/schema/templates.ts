import { sql } from 'drizzle-orm';
import {
  bigint,
  check,
  foreignKey,
  index,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { authUser } from './auth';
import { accounts } from './ledger';
import { ownRows } from './rls';
import { bankEvents } from './sync';

/**
 * §15's `parse_templates` (B09, D15, D87): a bank's wording with typed blanks, which reads a notification
 * into a payment the same way on the phone and on the server (docs/plans/B09-template-engine.md). A
 * template belongs to one person and one app; its id is a UUIDv5 of the person, the package and the
 * skeleton's hash (`templateId` in ../ids.ts), so the phone, the server and a retried draft all agree, and
 * a reworded notification is a new row while the old one stays to re-read old events. None ships (D87):
 * B10 drafts them, and B09's are fixtures in preview and test seeds only. Migration 0016 holds the
 * grants, the version trigger and `bank_events.parsed_by`'s reference here.
 */
const at = (name: string) => timestamp(name, { withTimezone: true });
const person = () =>
  uuid('user_id')
    .notNull()
    .references(() => authUser.id, { onDelete: 'cascade' });

export const TEMPLATE_KINDS = ['out', 'in', 'internal', 'hold', 'context', 'ignore'] as const;
export const IGNORE_REASONS = ['alert', 'promo', 'status', 'otp'] as const;
export const TEMPLATE_STATUSES = ['provisional', 'active', 'rejected'] as const;

export const parseTemplates = pgTable(
  'parse_templates',
  {
    id: uuid('id').notNull(),
    userId: person(),
    package: text('package').notNull(),
    kind: text('kind', { enum: TEMPLATE_KINDS }).notNull(),
    ignoreReason: text('ignore_reason', { enum: IGNORE_REASONS }),
    /** Only for `internal`: which way the money moves, seen from the notifying account. */
    direction: text('direction', { enum: ['out', 'in'] }),
    titleTemplate: text('title_template').notNull(),
    textTemplate: text('text_template').notNull(),
    /** Lowercase hex SHA-256 of the skeleton: the normalised title and text, joined by a newline. */
    skeletonHash: text('skeleton_hash').notNull(),
    accountId: uuid('account_id'),
    status: text('status', { enum: TEMPLATE_STATUSES }).notNull().default('provisional'),
    proposedFromEventId: uuid('proposed_from_event_id'),
    confirmedAt: at('confirmed_at'),
    createdAt: at('created_at').notNull().defaultNow(),
    updatedAt: at('updated_at').notNull().defaultNow(),
    version: bigint('version', { mode: 'number' }).notNull().default(0),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.id] }),
    uniqueIndex('parse_templates_skeleton').on(t.userId, t.package, t.skeletonHash),
    index('parse_templates_user_version_idx').on(t.userId, t.version),
    foreignKey({ columns: [t.userId, t.accountId], foreignColumns: [accounts.userId, accounts.id] }),
    foreignKey({ columns: [t.userId, t.proposedFromEventId], foreignColumns: [bankEvents.userId, bankEvents.id] }),
    check('parse_templates_hash_check', sql`${t.skeletonHash} ~ '^[0-9a-f]{64}$'`),
    check('parse_templates_package_check', sql`length(${t.package}) between 1 and 255`),
    check('parse_templates_text_check', sql`length(${t.titleTemplate}) <= 2000 and length(${t.textTemplate}) <= 4000`),
    check('parse_templates_ignore_reason_check', sql`(${t.kind} = 'ignore') = (${t.ignoreReason} is not null)`),
    check('parse_templates_direction_check', sql`(${t.kind} = 'internal') = (${t.direction} is not null)`),
    check('parse_templates_confirmed_check', sql`${t.confirmedAt} is null or ${t.status} = 'active'`),
    ...ownRows('parse_templates', t.userId, ['select', 'insert', 'update']),
  ],
).enableRLS();
