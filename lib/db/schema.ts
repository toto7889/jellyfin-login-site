import { sql } from "drizzle-orm"
import { boolean, integer, pgTable, smallint, text, timestamp } from "drizzle-orm/pg-core"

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

export const jflxIpBlocks = pgTable("jflx_ip_blocks", {
  ipHash: text("ip_hash").primaryKey(),
  reason: text("reason").notNull().default(""),
  createdBy: text("created_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
})

export const jflxSiteFeatures = pgTable("jflx_site_features", {
  id: smallint("id").primaryKey(),
  filmWaitQueueEnabled: boolean("film_wait_queue_enabled").notNull().default(false),
  filmWaitQueueCapacity: integer("film_wait_queue_capacity").notNull().default(20),
  unavailableEnabled: boolean("unavailable_enabled").notNull().default(false),
  blockedCountryCodes: text("blocked_country_codes").array().notNull().default(sql`'{}'::text[]`),
  updatedBy: text("updated_by"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
})

export const jflxWaitQueue = pgTable("jflx_wait_queue", {
  tokenHash: text("token_hash").primaryKey(),
  ipHash: text("ip_hash").notNull(),
  userId: text("user_id"),
  status: text("status").notNull().default("waiting"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
  admittedUntil: timestamp("admitted_until", { withTimezone: true }),
})
