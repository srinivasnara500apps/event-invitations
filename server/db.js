import { MongoClient } from 'mongodb'

export const COLLECTIONS = Object.freeze({
  weddings: 'weddings',
  staff: 'staff',
  sessions: 'sessions',
})

/** Creates the indexes the app relies on. Safe to run on every start: existing indexes are left alone. */
export async function ensureIndexes(db) {
  const weddings = db.collection(COLLECTIONS.weddings)
  await weddings.createIndex({ slug: 1 }, { unique: true, name: 'slug_unique' })
  await weddings.createIndex(
    { previewToken: 1 },
    { unique: true, name: 'preview_token_unique', partialFilterExpression: { previewToken: { $type: 'string' } } },
  )
  await weddings.createIndex({ updatedAt: -1 }, { name: 'updated_at' })

  await db.collection(COLLECTIONS.staff).createIndex({ email: 1 }, { unique: true, name: 'email_unique' })

  const sessions = db.collection(COLLECTIONS.sessions)
  // MongoDB deletes expired sessions by itself (checked about once a minute).
  await sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0, name: 'expires_ttl' })
  await sessions.createIndex({ staffId: 1 }, { name: 'staff_id' })
}

/**
 * Connects to MongoDB and verifies the connection with a ping, so a wrong URI or a stopped
 * database is reported at start-up instead of on the first guest request.
 */
export async function connectToDatabase({ mongoUri, mongoDbName }) {
  const client = new MongoClient(mongoUri, {
    appName: 'event-invitations',
    serverSelectionTimeoutMS: 5000,
  })

  try {
    await client.connect()
    const db = client.db(mongoDbName)
    await db.command({ ping: 1 })
    await ensureIndexes(db)
    return { client, db }
  } catch (error) {
    await client.close().catch(() => {})
    throw error
  }
}

const UNAVAILABLE_ERRORS = new Set([
  'MongoServerSelectionError',
  'MongoNetworkError',
  'MongoNetworkTimeoutError',
  'MongoNotConnectedError',
  'MongoTopologyClosedError',
])

/** True when an error means "the database cannot be reached right now" rather than a bug. */
export function isDatabaseUnavailable(error) {
  return UNAVAILABLE_ERRORS.has(error?.name)
}

/** Hides the password in a connection string before it is printed. */
export function redactUri(uri) {
  return uri.replace(/\/\/[^@/]*@/, '//***@')
}

/** A start-up message that says what to check, without printing credentials. */
export function describeConnectionError(error, mongoUri) {
  const hint = isDatabaseUnavailable(error)
    ? 'Is MongoDB running, and is MONGODB_URI correct?'
    : 'Check MONGODB_URI and the database user permissions.'
  return `Could not connect to MongoDB at ${redactUri(mongoUri)}. ${hint}\n${error.message}`
}
