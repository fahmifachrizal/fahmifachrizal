import { Pool } from "pg"

// The practice questions live in Postgres and are read while the site is built.
// When the database cannot be reached (not configured, down, blocked), every
// read throws LearnUnavailableError instead of crashing the build; the /learn
// pages catch it, build without data, and the web server answers 503 for them.
// Static export rejects a dynamic route whose generateStaticParams() returns
// nothing, so with no database each route gets one placeholder page that just
// shows the "unavailable" view.
export const UNAVAILABLE_SLUG = "unavailable"

export class LearnUnavailableError extends Error {
  constructor(cause?: unknown) {
    super("The learn database is unavailable", { cause })
    this.name = "LearnUnavailableError"
  }
}

const CONNECT_TIMEOUT_MS = 5_000
// After a failure, further reads fail at once for this long instead of each
// waiting out the connect timeout again (a build reads many times).
const RETRY_AFTER_MS = 30_000

// One pool per process, kept on globalThis so dev hot-reloads reuse it.
const globalForPg = globalThis as unknown as { pgPool?: Pool; learnFailedAt?: number }

function getPool(): { pool: Pool; table: string } {
  const connectionString = process.env.DATABASE_URL
  const schema = process.env.DATABASE_SCHEMA
  if (!connectionString || !schema) {
    throw new LearnUnavailableError(new Error("DATABASE_URL and DATABASE_SCHEMA must be set"))
  }

  if (!globalForPg.pgPool) {
    globalForPg.pgPool = new Pool({ connectionString, connectionTimeoutMillis: CONNECT_TIMEOUT_MS })
    // An idle client dropping must not become an uncaught exception.
    globalForPg.pgPool.on("error", () => {})
  }
  const pool = globalForPg.pgPool

  // The schema name contains a dot ("fahmifachrizal.com"), so it must be quoted.
  return { pool, table: `"${schema.replace(/"/g, '""')}".questions` }
}

async function query<T extends object>(
  sql: (table: string) => string,
  params: unknown[] = []
): Promise<T[]> {
  const failedAt = globalForPg.learnFailedAt
  if (failedAt !== undefined && Date.now() - failedAt < RETRY_AFTER_MS) {
    throw new LearnUnavailableError()
  }

  try {
    const { pool, table } = getPool()
    const { rows } = await pool.query<T>(sql(table), params)
    globalForPg.learnFailedAt = undefined
    return rows
  } catch (error) {
    globalForPg.learnFailedAt = Date.now()
    if (error instanceof LearnUnavailableError) throw error
    console.warn(
      `[learn] database unavailable: ${error instanceof Error ? error.message : String(error)}`
    )
    throw new LearnUnavailableError(error)
  }
}

// Runs a read and returns null when the database is unavailable, so a page can
// render its "unavailable" state without wrapping JSX in try/catch.
export async function orUnavailable<T>(work: () => Promise<T>): Promise<T | null> {
  try {
    return await work()
  } catch (error) {
    if (error instanceof LearnUnavailableError) return null
    throw error
  }
}

export const PREP_CONFIG: Record<string, { name: string; description: string }> = {
  gre: {
    name: "GRE",
    description: "Graduate Record Examination practice questions",
  },
  gmat: {
    name: "GMAT",
    description: "Graduate Management Admission Test practice questions",
  },
}

export interface PrepInfo {
  id: string
  name: string
  description: string
}

export interface Question {
  slug: string
  prep: string
  title: string
  topic: string
  difficulty: "easy" | "medium" | "hard"
  date: string
  content: string
}

let prepsCache: PrepInfo[] | null = null
const questionsCache = new Map<string, Question[]>()

export async function getPreps(): Promise<PrepInfo[]> {
  if (prepsCache) return prepsCache

  const rows = await query<{ prep: string }>(
    (table) => `SELECT DISTINCT prep FROM ${table} ORDER BY prep`
  )

  prepsCache = rows.map(({ prep: id }) => ({
    id,
    name: PREP_CONFIG[id]?.name ?? id.toUpperCase(),
    description: PREP_CONFIG[id]?.description ?? "",
  }))

  return prepsCache
}

export async function getQuestions(prep: string): Promise<Question[]> {
  const cached = questionsCache.get(prep)
  if (cached) return cached

  // to_char keeps `date` a plain "YYYY-MM-DD" string; node-pg would otherwise
  // hand back a JS Date (shifted by the local timezone).
  const rows = await query<Question>(
    (table) => `SELECT slug, prep, title, topic, difficulty,
            to_char(date, 'YYYY-MM-DD') AS date, content
       FROM ${table} AS q
      WHERE prep = $1
      ORDER BY q.date DESC`,
    [prep]
  )

  questionsCache.set(prep, rows)
  return rows
}

export async function getQuestion(
  prep: string,
  slug: string
): Promise<Question | null> {
  const questions = await getQuestions(prep)
  return questions.find((q) => q.slug === slug) ?? null
}
