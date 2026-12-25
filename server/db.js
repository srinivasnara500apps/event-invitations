import postgres from 'postgres'

/**
 * Postgres access (Supabase or any Postgres 14+).
 *
 * All tables live in their own schema (default `event_invitations`), so they never clash with the
 * tables of other apps in the same Supabase project and are not part of Supabase's public Data API.
 */

export const DEFAULT_SCHEMA = 'event_invitations'
const SCHEMA_PATTERN = /^[a-z_][a-z0-9_]{0,62}$/

export function isValidSchemaName(name) {
  return typeof name === 'string' && SCHEMA_PATTERN.test(name)
}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]'])

/** Supabase's transaction pooler (port 6543), the one meant for serverless hosts such as Vercel. */
function isTransactionPooler(databaseUrl) {
  try {
    return new URL(databaseUrl).port === '6543'
  } catch {
    return false
  }
}

/** Encrypted connections everywhere except this computer, unless the URL says otherwise (?sslmode=…). */
function sslOption(databaseUrl) {
  try {
    const url = new URL(databaseUrl)
    if (url.searchParams.has('sslmode') || url.searchParams.has('ssl')) return undefined
    return LOCAL_HOSTS.has(url.hostname) ? false : 'require'
  } catch {
    return 'require'
  }
}

/**
 * Creates the schema, tables and indexes the app relies on. Safe to run on every start:
 * existing objects are left alone. Row level security is switched on with no policies, so the
 * tables are closed to Supabase's Data API keys even if the schema is ever exposed; this server
 * connects as the database owner, which is not affected.
 */
export async function ensureSchema(sql, schema) {
  const s = sql(schema)
  const weddings = sql(`${schema}.weddings`)
  const staff = sql(`${schema}.staff`)
  const sessions = sql(`${schema}.sessions`)

  // Usually everything exists already: one quick look instead of a dozen statements on every start
  // (a serverless host starts often). Row level security is switched on last, so it being on for all
  // three tables means the earlier steps ran too.
  const [{ ready }] = await sql`
    select count(*) = 3 as ready
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = ${schema} and c.relkind = 'r' and c.relrowsecurity
      and c.relname in ('weddings', 'staff', 'sessions')`
  if (ready) return

  await sql`create schema if not exists ${s}`

  await sql`
    create table if not exists ${weddings} (
      id text primary key default gen_random_uuid()::text,
      slug text not null unique,
      status text not null check (status in ('draft', 'review', 'published', 'archived')),
      content jsonb not null,
      client jsonb not null default '{}'::jsonb,
      notes text not null default '',
      preview_token text unique,
      revision integer not null default 1,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now(),
      published_at timestamptz,
      created_by jsonb,
      updated_by jsonb
    )`
  await sql`create index if not exists weddings_updated_at on ${weddings} (updated_at desc)`

  await sql`
    create table if not exists ${staff} (
      id text primary key default gen_random_uuid()::text,
      email text not null unique,
      name text not null,
      role text not null check (role in ('admin', 'editor')),
      password_hash text not null,
      active boolean not null default true,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now(),
      last_login_at timestamptz
    )`

  await sql`
    create table if not exists ${sessions} (
      id text primary key,
      staff_id text not null references ${staff} (id) on delete cascade,
      user_agent text not null default '',
      created_at timestamptz not null default now(),
      last_seen_at timestamptz not null default now(),
      expires_at timestamptz not null
    )`
  await sql`create index if not exists sessions_staff_id on ${sessions} (staff_id)`
  await sql`create index if not exists sessions_expires_at on ${sessions} (expires_at)`

  for (const table of [weddings, staff, sessions]) {
    await sql`alter table ${table} enable row level security`
  }
}

/**
 * Connects to Postgres, checks the connection and prepares the tables, so a wrong address or a
 * paused database is reported at start-up instead of on the first guest request.
 * @returns {{ sql, schema, ping: () => Promise<void>, close: () => Promise<void> }}
 */
export async function connectToDatabase({ databaseUrl, databaseSchema = DEFAULT_SCHEMA, poolSize = 5 }) {
  if (!isValidSchemaName(databaseSchema)) throw new Error(`Invalid database schema name "${databaseSchema}".`)

  const sql = postgres(databaseUrl, {
    // Required by Supabase's transaction pooler (port 6543); harmless elsewhere.
    prepare: false,
    ssl: sslOption(databaseUrl),
    // Small pool: Supabase's session pooler allows only ~15 connections per project on small plans,
    // shared with every other app using that project. Idle connections are handed back after a minute.
    max: poolSize,
    connect_timeout: 10,
    idle_timeout: 60,
    // A backstop for a database or pooler that stops answering: the query fails instead of hanging.
    query_timeout: 30,
    // Older versions of Supabase's transaction pooler hang on pipelined queries; send one at a time there.
    ...(isTransactionPooler(databaseUrl) ? { max_pipeline: 1 } : {}),
    onnotice: () => {},
    connection: { application_name: 'event-invitations' },
  })

  try {
    await sql`select 1`
    await ensureSchema(sql, databaseSchema)
  } catch (error) {
    await sql.end({ timeout: 1 }).catch(() => {})
    throw error
  }

  return {
    sql,
    schema: databaseSchema,
    async ping() {
      await sql`select 1`
    },
    close: () => sql.end({ timeout: 5 }),
  }
}

const UNAVAILABLE_CODES = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'ENOTFOUND',
  'EAI_AGAIN',
  'ETIMEDOUT',
  'EHOSTUNREACH',
  'ENETUNREACH',
  'CONNECT_TIMEOUT',
  'CONNECTION_CLOSED',
  'CONNECTION_ENDED',
  'CONNECTION_DESTROYED',
  'QUERY_TIMEOUT',
  'QUEUE_TIMEOUT',
  '57P01', // admin shutdown
  '57P02', // crash shutdown
  '57P03', // cannot connect now (starting up, or a paused Supabase project waking)
  '53300', // too many connections
])

/** True when an error means "the database cannot be reached right now" rather than a bug. */
export function isDatabaseUnavailable(error) {
  const code = error?.code
  if (typeof code !== 'string') return false
  return UNAVAILABLE_CODES.has(code) || code.startsWith('08') // 08xxx: connection exceptions
}

/** Hides the password in a connection string before it is printed. */
export function redactUri(uri) {
  return String(uri).replace(/\/\/[^@/]*@/, '//***@')
}

/** A start-up message that says what to check, without printing credentials. */
export function describeConnectionError(error, databaseUrl) {
  let hint = 'Check DATABASE_URL and the database user permissions.'
  if (error?.code === '28P01') hint = 'The database password in DATABASE_URL is wrong.'
  else if (error?.code === 'ENOTFOUND' || error?.code === 'ENETUNREACH' || error?.code === 'EHOSTUNREACH') {
    hint = 'The database host cannot be reached. On Supabase, use the "Session pooler" connection string (it works over IPv4).'
  } else if (isDatabaseUnavailable(error)) {
    hint = 'Is the database running, and is DATABASE_URL correct? A paused Supabase project must be restored from its dashboard first.'
  }
  return `Could not connect to the database at ${redactUri(databaseUrl)}. ${hint}\n${error?.message ?? error}`
}
