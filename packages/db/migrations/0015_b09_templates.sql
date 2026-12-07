CREATE TABLE "parse_templates" (
	"id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"package" text NOT NULL,
	"kind" text NOT NULL,
	"ignore_reason" text,
	"direction" text,
	"title_template" text NOT NULL,
	"text_template" text NOT NULL,
	"skeleton_hash" text NOT NULL,
	"account_id" uuid,
	"status" text DEFAULT 'provisional' NOT NULL,
	"proposed_from_event_id" uuid,
	"confirmed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"version" bigint DEFAULT 0 NOT NULL,
	CONSTRAINT "parse_templates_user_id_id_pk" PRIMARY KEY("user_id","id"),
	CONSTRAINT "parse_templates_hash_check" CHECK ("parse_templates"."skeleton_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "parse_templates_package_check" CHECK (length("parse_templates"."package") between 1 and 255),
	CONSTRAINT "parse_templates_text_check" CHECK (length("parse_templates"."title_template") <= 2000 and length("parse_templates"."text_template") <= 4000),
	CONSTRAINT "parse_templates_ignore_reason_check" CHECK (("parse_templates"."kind" = 'ignore') = ("parse_templates"."ignore_reason" is not null)),
	CONSTRAINT "parse_templates_direction_check" CHECK (("parse_templates"."kind" = 'internal') = ("parse_templates"."direction" is not null)),
	CONSTRAINT "parse_templates_confirmed_check" CHECK ("parse_templates"."confirmed_at" is null or "parse_templates"."status" = 'active')
);
--> statement-breakpoint
ALTER TABLE "parse_templates" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "parse_templates" ADD CONSTRAINT "parse_templates_user_id_auth_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."auth_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parse_templates" ADD CONSTRAINT "parse_templates_user_id_account_id_accounts_user_id_id_fk" FOREIGN KEY ("user_id","account_id") REFERENCES "public"."accounts"("user_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parse_templates" ADD CONSTRAINT "parse_templates_user_id_proposed_from_event_id_bank_events_user_id_id_fk" FOREIGN KEY ("user_id","proposed_from_event_id") REFERENCES "public"."bank_events"("user_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "parse_templates_skeleton" ON "parse_templates" USING btree ("user_id","package","skeleton_hash");--> statement-breakpoint
CREATE INDEX "parse_templates_user_version_idx" ON "parse_templates" USING btree ("user_id","version");--> statement-breakpoint
CREATE POLICY "parse_templates_own_select" ON "parse_templates" AS PERMISSIVE FOR SELECT TO "app_user" USING ("parse_templates"."user_id" = (select nullif(current_setting('app.user_id', true), '')::uuid));--> statement-breakpoint
CREATE POLICY "parse_templates_own_insert" ON "parse_templates" AS PERMISSIVE FOR INSERT TO "app_user" WITH CHECK ("parse_templates"."user_id" = (select nullif(current_setting('app.user_id', true), '')::uuid));--> statement-breakpoint
CREATE POLICY "parse_templates_own_update" ON "parse_templates" AS PERMISSIVE FOR UPDATE TO "app_user" USING ("parse_templates"."user_id" = (select nullif(current_setting('app.user_id', true), '')::uuid)) WITH CHECK ("parse_templates"."user_id" = (select nullif(current_setting('app.user_id', true), '')::uuid));