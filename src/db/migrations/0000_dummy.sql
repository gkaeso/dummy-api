CREATE TABLE "dummies" (
	"id" integer GENERATED ALWAYS AS IDENTITY (sequence name "dummies_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"uuid" uuid NOT NULL,
	"value" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "dummies_pk" PRIMARY KEY("id"),
	CONSTRAINT "dummies_uuid_uq" UNIQUE("uuid")
);
--> statement-breakpoint
CREATE UNIQUE INDEX "dummies_uuid_idx" ON "dummies" USING btree ("uuid");