import { pgTable, smallint, text, timestamp } from "drizzle-orm/pg-core"

export const jflxSiteStatus = pgTable("jflx_site_status", {
  id: smallint("id").primaryKey(),
  mode: text("mode").notNull(),
  title: text("title").notNull().default(""),
  message: text("message").notNull().default(""),
  updatedBy: text("updated_by"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
})
