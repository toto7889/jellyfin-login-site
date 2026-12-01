import "server-only"
import { drizzle } from "drizzle-orm/node-postgres"
import { Pool } from "pg"
import * as schema from "./schema"

const globalForPostgres = globalThis as typeof globalThis & { jflxPgPool?: Pool }

const pool = globalForPostgres.jflxPgPool ?? new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
  idleTimeoutMillis: 10_000,
  connectionTimeoutMillis: 5_000,
})

if (process.env.NODE_ENV !== "production") globalForPostgres.jflxPgPool = pool

export const db = drizzle(pool, { schema })
