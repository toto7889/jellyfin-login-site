import { integer, pgTable, smallint, text, timestamp } from "drizzle-orm/pg-core"

export const jflxAuthSessions = pgTable("jflx_auth_sessions", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  userName: text("user_name").notNull(),
  accessToken: text("access_token").notNull(),
  deviceId: text("device_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
})

export const jflxAccessGuards = pgTable("jflx_access_guards", {
  ipHash: text("ip_hash").primaryKey(),
  attemptCount: integer("attempt_count").notNull().default(0),
  windowStartedAt: timestamp("window_started_at", { withTimezone: true }).notNull().defaultNow(),
  blockedUntil: timestamp("blocked_until", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
})

export const jflxSiteStatus = pgTable("jflx_site_status", {
  id: smallint("id").primaryKey(),
  mode: text("mode").notNull(),
  title: text("title").notNull().default(""),
  message: text("message").notNull().default(""),
  updatedBy: text("updated_by"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
})
