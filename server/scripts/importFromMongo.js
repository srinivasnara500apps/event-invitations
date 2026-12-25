import { loadEnvFile, readConfig } from '../config.js'
import { connectToDatabase, describeConnectionError, redactUri } from '../db.js'
import { WEDDING_STATUSES } from '../lib/weddingContent.js'
import { newPreviewToken } from '../repositories/weddingRepository.js'
import { STAFF_ROLES } from '../repositories/staffRepository.js'

/**
 * One-time copy of the weddings and staff accounts from the earlier MongoDB version into Postgres.
 *   npm run db:import-mongo               copies everything that is not in Postgres yet
 *   npm run db:import-mongo -- --dry-run  shows what would be copied, writes nothing
 *
 * MongoDB is only read (MONGODB_URI, default mongodb://127.0.0.1:27017; MONGODB_DB, default
 * andhra_wedding). Weddings keep their old ids, because uploaded photos sit in Cloudinary folders
 * named after them. Staff keep their passwords. Weddings whose link, and accounts whose email,
 * already exist in Postgres are skipped, so running it twice is harmless. Sessions are not copied:
 * staff sign in again.
 */
const KNOWN_FLAGS = new Set(['--dry-run'])

/** Plain JSON, as Postgres stores it (dates become ISO text, ids become hex). */
const toJson = (value) => (value == null ? value : JSON.parse(JSON.stringify(value)))

const toDate = (value, fallback = null) => (value instanceof Date && !Number.isNaN(value.getTime()) ? value : fallback)

function toActor(actor) {
  return actor ? { id: actor.id == null ? null : String(actor.id), name: String(actor.name ?? '') } : null
}

async function openMongo(uri, dbName) {
  let MongoClient
  try {
    ;({ MongoClient } = await import('mongodb'))
  } catch {
    throw new Error('The mongodb package is not installed here. Run "npm install" (it is a development dependency) and try again.')
  }
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000, readPreference: 'primaryPreferred' })
  try {
    await client.connect()
    const db = client.db(dbName)
    await db.command({ ping: 1 })
    return { client, db }
  } catch (error) {
    await client.close().catch(() => {})
    throw new Error(`Could not read MongoDB at ${redactUri(uri)}: ${error.message}`)
  }
}

async function importWeddings(tx, table, records, log) {
  const counts = { copied: 0, skipped: 0, invalid: 0 }
  for (const record of records) {
    const id = record._id.toHexString()
    if (!WEDDING_STATUSES.includes(record.status) || typeof record.slug !== 'string' || !record.content) {
      counts.invalid += 1
      log(`  ! wedding ${id} (${record.slug ?? 'no link'}) skipped: missing link, content or a known status`)
      continue
    }
    const now = new Date()
    const createdAt = toDate(record.createdAt, now)
    const inserted = await tx`
      insert into ${table} ${tx({
        id,
        slug: record.slug,
        status: record.status,
        content: toJson(record.content),
        client: toJson(record.client) ?? {},
        notes: typeof record.notes === 'string' ? record.notes : '',
        preview_token: typeof record.previewToken === 'string' ? record.previewToken : newPreviewToken(),
        revision: Number.isInteger(record.revision) && record.revision > 0 ? record.revision : 1,
        created_at: createdAt,
        updated_at: toDate(record.updatedAt, createdAt),
        published_at: toDate(record.publishedAt),
        created_by: toActor(record.createdBy),
        updated_by: toActor(record.updatedBy),
      })}
      on conflict do nothing
      returning id`
    if (inserted.length) {
      counts.copied += 1
      log(`  + wedding ${record.slug} (${record.status})`)
    } else {
      counts.skipped += 1
      log(`  = wedding ${record.slug}: already in Postgres, left as it is`)
    }
  }
  return counts
}

async function importStaff(tx, table, members, log) {
  const counts = { copied: 0, skipped: 0, invalid: 0 }
  for (const member of members) {
    const id = member._id.toHexString()
    if (typeof member.email !== 'string' || typeof member.passwordHash !== 'string' || !STAFF_ROLES.includes(member.role)) {
      counts.invalid += 1
      log(`  ! account ${id} skipped: missing email, password or a known role`)
      continue
    }
    const createdAt = toDate(member.createdAt, new Date())
    const inserted = await tx`
      insert into ${table} ${tx({
        id,
        email: member.email.trim().toLowerCase(),
        name: String(member.name ?? '').trim() || member.email,
        role: member.role,
        password_hash: member.passwordHash,
        active: member.active !== false,
        created_at: createdAt,
        updated_at: toDate(member.updatedAt, createdAt),
        last_login_at: toDate(member.lastLoginAt),
      })}
      on conflict do nothing
      returning id`
    if (inserted.length) {
      counts.copied += 1
      log(`  + account ${member.email} (${member.role}${member.active === false ? ', disabled' : ''})`)
    } else {
      counts.skipped += 1
      log(`  = account ${member.email}: already in Postgres, left as it is`)
    }
  }
  return counts
}

class DryRunRollback extends Error {}

async function main() {
  const flags = process.argv.slice(2)
  const unknown = flags.filter((flag) => !KNOWN_FLAGS.has(flag))
  if (unknown.length) throw new Error(`Unknown option(s): ${unknown.join(' ')}. Supported: --dry-run`)
  const dryRun = flags.includes('--dry-run')

  loadEnvFile()
  const config = readConfig({ isProduction: false })
  const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017'
  const mongoDbName = process.env.MONGODB_DB || 'andhra_wedding'

  const mongo = await openMongo(mongoUri, mongoDbName)
  let database
  try {
    const weddings = await mongo.db.collection('weddings').find({}).sort({ createdAt: 1 }).toArray()
    const staff = await mongo.db.collection('staff').find({}).sort({ createdAt: 1 }).toArray()
    console.log(`[import] MongoDB "${mongoDbName}": ${weddings.length} wedding(s), ${staff.length} staff account(s).`)

    database = await connectToDatabase(config).catch((error) => {
      throw new Error(describeConnectionError(error, config.databaseUrl))
    })
    const { sql, schema } = database
    let summary
    try {
      // All or nothing: a problem halfway leaves Postgres as it was.
      await sql.begin(async (tx) => {
        const log = (line) => console.log(line)
        // Accounts first, so the people named on weddings exist before the weddings do.
        console.log('[import] Staff accounts:')
        const staffCounts = await importStaff(tx, tx(`${schema}.staff`), staff, log)
        console.log('[import] Weddings:')
        const weddingCounts = await importWeddings(tx, tx(`${schema}.weddings`), weddings, log)
        summary = { staffCounts, weddingCounts }
        if (dryRun) throw new DryRunRollback()
      })
    } catch (error) {
      if (!(error instanceof DryRunRollback)) throw error
    }

    const { staffCounts, weddingCounts } = summary
    const verb = dryRun ? 'would copy' : 'copied'
    console.log(
      `[import] ${dryRun ? 'Dry run, nothing written: ' : 'Done: '}${verb} ${weddingCounts.copied} wedding(s) and ` +
        `${staffCounts.copied} account(s) into schema "${schema}"; ` +
        `${weddingCounts.skipped + staffCounts.skipped} already there, ${weddingCounts.invalid + staffCounts.invalid} unusable.`,
    )
    if (!dryRun && staffCounts.copied) console.log('[import] Staff sign in with their existing passwords.')
  } finally {
    await mongo.client.close()
    await database?.close()
  }
}

main().catch((error) => {
  console.error(`[import] ${error.message}`)
  process.exit(1)
})
