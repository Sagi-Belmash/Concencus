CREATE TYPE "public"."side" AS ENUM('A', 'B');--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"auth_id" text NOT NULL,
	"username" "citext" NOT NULL,
	"display_name" text,
	"email" "citext",
	"avatar_key" text,
	"bio" text,
	"role" text DEFAULT 'user' NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"show_votes" boolean DEFAULT false NOT NULL,
	"deleted_at" timestamp with time zone,
	"minds_changed" integer DEFAULT 0 NOT NULL,
	"persuaded_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_auth_id_unique" UNIQUE("auth_id"),
	CONSTRAINT "users_username_unique" UNIQUE("username"),
	CONSTRAINT "users_role_chk" CHECK ("users"."role" in ('user','moderator','admin')),
	CONSTRAINT "users_status_chk" CHECK ("users"."status" in ('active','suspended','deleted')),
	CONSTRAINT "users_counters_chk" CHECK ("users"."minds_changed" >= 0 and "users"."persuaded_count" >= 0)
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" "smallserial" PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "debates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"author_id" uuid NOT NULL,
	"category_id" smallint,
	"title" text NOT NULL,
	"description" text,
	"side_a_label" text NOT NULL,
	"side_b_label" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"ends_at" timestamp with time zone,
	"edited_at" timestamp with time zone,
	"votes_a" integer DEFAULT 0 NOT NULL,
	"votes_b" integer DEFAULT 0 NOT NULL,
	"changes_to_a" integer DEFAULT 0 NOT NULL,
	"changes_to_b" integer DEFAULT 0 NOT NULL,
	"argument_count" integer DEFAULT 0 NOT NULL,
	"hot_score" double precision DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "debates_status_chk" CHECK ("debates"."status" in ('open','closed','locked','removed')),
	CONSTRAINT "debates_labels_differ_chk" CHECK (lower("debates"."side_a_label") <> lower("debates"."side_b_label")),
	CONSTRAINT "debates_lengths_chk" CHECK (char_length("debates"."title") between 1 and 120
        and char_length(coalesce("debates"."description", '')) <= 1000
        and char_length("debates"."side_a_label") between 1 and 40
        and char_length("debates"."side_b_label") between 1 and 40),
	CONSTRAINT "debates_counters_chk" CHECK ("debates"."votes_a" >= 0 and "debates"."votes_b" >= 0 and "debates"."changes_to_a" >= 0 and "debates"."changes_to_b" >= 0 and "debates"."argument_count" >= 0)
);
--> statement-breakpoint
CREATE TABLE "stances" (
	"user_id" uuid NOT NULL,
	"debate_id" uuid NOT NULL,
	"side" "side" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "stances_user_id_debate_id_pk" PRIMARY KEY("user_id","debate_id")
);
--> statement-breakpoint
CREATE TABLE "arguments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"debate_id" uuid NOT NULL,
	"author_id" uuid NOT NULL,
	"author_side" "side" NOT NULL,
	"parent_id" uuid,
	"root_id" uuid,
	"depth" smallint DEFAULT 0 NOT NULL,
	"body" text NOT NULL,
	"image_key" text,
	"image_status" text,
	"helpful_count" integer DEFAULT 0 NOT NULL,
	"persuaded_count" integer DEFAULT 0 NOT NULL,
	"reply_count" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'visible' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"edited_at" timestamp with time zone,
	CONSTRAINT "arguments_depth_chk" CHECK ("arguments"."depth" between 0 and 3),
	CONSTRAINT "arguments_shape_chk" CHECK (("arguments"."parent_id" is null and "arguments"."depth" = 0 and "arguments"."root_id" is null)
        or ("arguments"."parent_id" is not null and "arguments"."depth" > 0 and "arguments"."root_id" is not null)),
	CONSTRAINT "arguments_status_chk" CHECK ("arguments"."status" in ('visible','hidden','deleted')),
	CONSTRAINT "arguments_image_chk" CHECK ("arguments"."image_status" is null or "arguments"."image_status" in ('pending','ok','hidden')),
	CONSTRAINT "arguments_body_chk" CHECK (char_length("arguments"."body") between 1 and 2000),
	CONSTRAINT "arguments_counters_chk" CHECK ("arguments"."helpful_count" >= 0 and "arguments"."persuaded_count" >= 0 and "arguments"."reply_count" >= 0)
);
--> statement-breakpoint
CREATE TABLE "mind_changes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"debate_id" uuid NOT NULL,
	"from_side" "side" NOT NULL,
	"to_side" "side" NOT NULL,
	"credited_argument_id" uuid NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mind_changes_sides_chk" CHECK ("mind_changes"."from_side" <> "mind_changes"."to_side"),
	CONSTRAINT "mind_changes_note_chk" CHECK ("mind_changes"."note" is null or char_length("mind_changes"."note") <= 280)
);
--> statement-breakpoint
CREATE TABLE "reactions" (
	"user_id" uuid NOT NULL,
	"argument_id" uuid NOT NULL,
	"kind" text DEFAULT 'helpful' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reactions_user_id_argument_id_kind_pk" PRIMARY KEY("user_id","argument_id","kind"),
	CONSTRAINT "reactions_kind_chk" CHECK ("reactions"."kind" in ('helpful'))
);
--> statement-breakpoint
CREATE TABLE "blocks" (
	"blocker_id" uuid NOT NULL,
	"blocked_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "blocks_blocker_id_blocked_id_pk" PRIMARY KEY("blocker_id","blocked_id"),
	CONSTRAINT "blocks_not_self_chk" CHECK ("blocks"."blocker_id" <> "blocks"."blocked_id")
);
--> statement-breakpoint
CREATE TABLE "moderation_actions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"moderator_id" uuid NOT NULL,
	"action" text NOT NULL,
	"target_type" text NOT NULL,
	"target_id" uuid NOT NULL,
	"reason" text NOT NULL,
	"report_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "moderation_actions_action_chk" CHECK ("moderation_actions"."action" in ('hide','restore','lock','unlock','suspend','unsuspend','dismiss')),
	CONSTRAINT "moderation_actions_target_chk" CHECK ("moderation_actions"."target_type" in ('debate','argument','reply','user'))
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"type" text NOT NULL,
	"payload" jsonb NOT NULL,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reporter_id" uuid NOT NULL,
	"target_type" text NOT NULL,
	"target_id" uuid NOT NULL,
	"reason" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"resolved_by" uuid,
	"resolved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reports_target_chk" CHECK ("reports"."target_type" in ('debate','argument','reply','user')),
	CONSTRAINT "reports_status_chk" CHECK ("reports"."status" in ('open','actioned','dismissed'))
);
--> statement-breakpoint
CREATE TABLE "vote_snapshots" (
	"debate_id" uuid NOT NULL,
	"hour" timestamp with time zone NOT NULL,
	"votes_a" integer NOT NULL,
	"votes_b" integer NOT NULL,
	CONSTRAINT "vote_snapshots_debate_id_hour_pk" PRIMARY KEY("debate_id","hour")
);
--> statement-breakpoint
ALTER TABLE "debates" ADD CONSTRAINT "debates_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "debates" ADD CONSTRAINT "debates_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stances" ADD CONSTRAINT "stances_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stances" ADD CONSTRAINT "stances_debate_id_debates_id_fk" FOREIGN KEY ("debate_id") REFERENCES "public"."debates"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "arguments" ADD CONSTRAINT "arguments_debate_id_debates_id_fk" FOREIGN KEY ("debate_id") REFERENCES "public"."debates"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "arguments" ADD CONSTRAINT "arguments_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "arguments" ADD CONSTRAINT "arguments_parent_id_arguments_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."arguments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "arguments" ADD CONSTRAINT "arguments_root_id_arguments_id_fk" FOREIGN KEY ("root_id") REFERENCES "public"."arguments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mind_changes" ADD CONSTRAINT "mind_changes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mind_changes" ADD CONSTRAINT "mind_changes_debate_id_debates_id_fk" FOREIGN KEY ("debate_id") REFERENCES "public"."debates"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mind_changes" ADD CONSTRAINT "mind_changes_credited_argument_id_arguments_id_fk" FOREIGN KEY ("credited_argument_id") REFERENCES "public"."arguments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reactions" ADD CONSTRAINT "reactions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reactions" ADD CONSTRAINT "reactions_argument_id_arguments_id_fk" FOREIGN KEY ("argument_id") REFERENCES "public"."arguments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "blocks" ADD CONSTRAINT "blocks_blocker_id_users_id_fk" FOREIGN KEY ("blocker_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "blocks" ADD CONSTRAINT "blocks_blocked_id_users_id_fk" FOREIGN KEY ("blocked_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "moderation_actions" ADD CONSTRAINT "moderation_actions_moderator_id_users_id_fk" FOREIGN KEY ("moderator_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "moderation_actions" ADD CONSTRAINT "moderation_actions_report_id_reports_id_fk" FOREIGN KEY ("report_id") REFERENCES "public"."reports"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_reporter_id_users_id_fk" FOREIGN KEY ("reporter_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_resolved_by_users_id_fk" FOREIGN KEY ("resolved_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vote_snapshots" ADD CONSTRAINT "vote_snapshots_debate_id_debates_id_fk" FOREIGN KEY ("debate_id") REFERENCES "public"."debates"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "debates_hot_idx" ON "debates" USING btree ("hot_score" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "debates_created_idx" ON "debates" USING btree ("created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "debates_category_created_idx" ON "debates" USING btree ("category_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "debates_top_idx" ON "debates" USING btree (("votes_a" + "votes_b") desc);--> statement-breakpoint
CREATE INDEX "debates_author_created_idx" ON "debates" USING btree ("author_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "debates_ends_at_idx" ON "debates" USING btree ("ends_at") WHERE "debates"."status" = 'open' and "debates"."ends_at" is not null;--> statement-breakpoint
CREATE INDEX "debates_title_trgm_idx" ON "debates" USING gin ("title" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "stances_debate_idx" ON "stances" USING btree ("debate_id");--> statement-breakpoint
CREATE INDEX "arguments_side_idx" ON "arguments" USING btree ("debate_id","author_side","parent_id","helpful_count" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "arguments_root_idx" ON "arguments" USING btree ("root_id","created_at");--> statement-breakpoint
CREATE INDEX "arguments_parent_idx" ON "arguments" USING btree ("parent_id","created_at");--> statement-breakpoint
CREATE INDEX "arguments_author_idx" ON "arguments" USING btree ("author_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE UNIQUE INDEX "mind_changes_user_credit_uq" ON "mind_changes" USING btree ("user_id","credited_argument_id");--> statement-breakpoint
CREATE INDEX "mind_changes_cooldown_idx" ON "mind_changes" USING btree ("user_id","debate_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "mind_changes_debate_idx" ON "mind_changes" USING btree ("debate_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "reactions_argument_idx" ON "reactions" USING btree ("argument_id");--> statement-breakpoint
CREATE INDEX "moderation_actions_created_idx" ON "moderation_actions" USING btree ("created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "notifications_user_idx" ON "notifications" USING btree ("user_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "reports_queue_idx" ON "reports" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "reports_target_idx" ON "reports" USING btree ("target_type","target_id");