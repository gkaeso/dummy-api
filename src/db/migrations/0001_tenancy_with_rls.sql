ALTER TABLE "dummies" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "dummies" FORCE ROW LEVEL SECURITY;
ALTER TABLE "dummies" ADD COLUMN "tenant_id" text NOT NULL;--> statement-breakpoint
ALTER TABLE "dummies" DROP CONSTRAINT "dummies_pk";
--> statement-breakpoint
ALTER TABLE "dummies" ADD CONSTRAINT "dummies_pk" PRIMARY KEY("tenant_id","id");--> statement-breakpoint
CREATE POLICY "tenancy_policy_dummies" ON "dummies" AS PERMISSIVE FOR ALL TO "app_user" USING (tenant_id = current_setting('app.current_tenant_id', true)) WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));