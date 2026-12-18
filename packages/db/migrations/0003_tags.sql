CREATE TABLE "debate_tags" (
	"debate_id" uuid NOT NULL,
	"tag_id" integer NOT NULL,
	CONSTRAINT "debate_tags_debate_id_tag_id_pk" PRIMARY KEY("debate_id","tag_id")
);
--> statement-breakpoint
CREATE TABLE "tags" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" "citext" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tags_name_unique" UNIQUE("name"),
	CONSTRAINT "tags_name_length_chk" CHECK (char_length("tags"."name") between 2 and 24)
);
--> statement-breakpoint
ALTER TABLE "debate_tags" ADD CONSTRAINT "debate_tags_debate_id_debates_id_fk" FOREIGN KEY ("debate_id") REFERENCES "public"."debates"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "debate_tags" ADD CONSTRAINT "debate_tags_tag_id_tags_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."tags"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "debate_tags_tag_debate_idx" ON "debate_tags" USING btree ("tag_id","debate_id");