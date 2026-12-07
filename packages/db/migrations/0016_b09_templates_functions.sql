-- B09's grants, triggers and references (spec §15, D87). RLS decides which rows; grants decide which
-- operations and columns exist. A template is never deleted, and never reworded in place: its kind,
-- wording, hash and app are fixed, and a changed wording is a new row (the id is the skeleton's).

GRANT SELECT, INSERT ON parse_templates TO app_user;
--> statement-breakpoint
-- what changes on a template: its status (provisional, active, rejected), when it was confirmed, the
-- account it's for, and when it last changed. Everything else is written once.
GRANT UPDATE (status, confirmed_at, account_id, updated_at) ON parse_templates TO app_user;
--> statement-breakpoint

-- The enums are the schema's (templates.ts: TEMPLATE_KINDS, IGNORE_REASONS, TEMPLATE_STATUSES). Drizzle
-- writes an enum as text alone, so the database refuses a value outside them here, as bank_events does.
ALTER TABLE parse_templates ADD CONSTRAINT parse_templates_kind_check
  CHECK (kind in ('out', 'in', 'internal', 'hold', 'context', 'ignore'));
--> statement-breakpoint
ALTER TABLE parse_templates ADD CONSTRAINT parse_templates_status_enum_check
  CHECK (status in ('provisional', 'active', 'rejected'));
--> statement-breakpoint
ALTER TABLE parse_templates ADD CONSTRAINT parse_templates_ignore_reason_enum_check
  CHECK (ignore_reason is null or ignore_reason in ('alert', 'promo', 'status', 'otp'));
--> statement-breakpoint
ALTER TABLE parse_templates ADD CONSTRAINT parse_templates_direction_enum_check
  CHECK (direction is null or direction in ('out', 'in'));
--> statement-breakpoint

-- What the phone keeps offline is ordered by B07's one counter (§5): templates join it like the rest.
CREATE TRIGGER parse_templates_version BEFORE INSERT OR UPDATE ON parse_templates
FOR EACH ROW EXECUTE FUNCTION sync_version_bump();
--> statement-breakpoint

-- An event records which template read it (`parsed_by`, B07's column). The reference stays within one
-- person, like every other (the composite key), so a template id of someone else's is a foreign key
-- failure, not a leak.
ALTER TABLE bank_events ADD CONSTRAINT bank_events_parsed_by_fk FOREIGN KEY (user_id, parsed_by)
  REFERENCES parse_templates (user_id, id);
--> statement-breakpoint
CREATE INDEX bank_events_parsed_by_idx ON bank_events (user_id, parsed_by);
