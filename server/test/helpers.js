import { once } from 'node:events'
import { randomBytes } from 'node:crypto'
import { createApp } from '../app.js'
import { connectToDatabase } from '../db.js'
import { toPublicWedding } from '../lib/weddingContent.js'

export const TEMPLATE = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <!--app-meta:start-->
    <title>Wedding Invitation</title>
    <meta property="og:title" content="Wedding Invitation" />
    <!--app-meta:end-->
  </head>
  <body><div id="app"></div></body>
</html>`

/**
 * Tests that need a real Postgres run when TEST_DATABASE_URL is set, e.g.
 *   TEST_DATABASE_URL=postgres://postgres@127.0.0.1:5432/postgres npm test
 * Each run gets its own throw-away schema, dropped afterwards; nothing else in that database is touched.
 */
export const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL

export async function connectTestDatabase() {
  return connectToDatabase({ databaseUrl: TEST_DATABASE_URL, databaseSchema: `test_${randomBytes(6).toString('hex')}` })
}

export async function dropTestDatabase(database) {
  if (!database) return
  await database.sql`drop schema if exists ${database.sql(database.schema)} cascade`
  await database.close()
}

export function databaseUnavailableError() {
  return Object.assign(new Error('connect ECONNREFUSED 127.0.0.1:5432'), { code: 'ECONNREFUSED' })
}

/** In-memory stand-in for the wedding repository, with the same query rules. */
export function createFakeRepository(records, { failWith = null } = {}) {
  const calls = []
  return {
    calls,
    async findPublishedBySlug(slug) {
      calls.push(slug)
      if (failWith) throw failWith
      return toPublicWedding(records.find((record) => record.slug === slug && record.status === 'published'))
    },
    async findPreview(token) {
      calls.push(`preview:${token}`)
      if (failWith) throw failWith
      const record = records.find((r) => r.previewToken === token && r.status !== 'archived')
      return record ? { status: record.status, wedding: toPublicWedding(record) } : null
    },
  }
}

export function createSilentLogger() {
  const entries = { error: [], warn: [], log: [] }
  return {
    entries,
    error: (...args) => entries.error.push(args),
    warn: (...args) => entries.warn.push(args),
    log: (...args) => entries.log.push(args),
  }
}

/** Starts the app on a free port. Returns its base URL and a close function. */
export async function startTestServer(options) {
  const app = createApp({
    checkHealth: async () => {},
    getTemplate: async () => TEMPLATE,
    logger: createSilentLogger(),
    ...options,
  })
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return {
    baseUrl: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  }
}

export const sampleRecord = {
  slug: 'ravi-weds-sita',
  status: 'published',
  // Record-level data that must never reach guests (Phase 3 will keep client details here).
  client: { phone: '+91 90000 00000', notes: 'internal' },
  content: {
    locale: 'en-IN',
    timeZone: 'Asia/Kolkata',
    groom: { displayName: 'Ravi' },
    bride: { displayName: 'Sita' },
    muhurtham: { datetime: '2027-02-26T10:42:00+05:30' },
    meta: { image: { src: '/images/share.jpg', width: 1200, height: 630, alt: 'Ravi & Sita' } },
  },
}

export const draftRecord = {
  slug: 'draft-wedding',
  status: 'draft',
  previewToken: 'draft-preview-token-0123456789abcdef',
  content: {
    groom: { displayName: 'Draft' },
    bride: { displayName: 'Only' },
    muhurtham: { datetime: '2027-03-01T09:00:00+05:30' },
  },
}

/** A stand-in for Cloudinary's Admin API (cloud "democloud"), recording every request. Never touches the network. */
export function fakeCloudinaryApi({ files = [], failDeletes = false, pageSize = 2, status = 200, folderMode = 'dynamic' } = {}) {
  const requests = []
  const stored = new Map(files.map((file) => [`${file.resourceType}:${file.publicId}`, file]))
  async function fetch(url, init) {
    const parsed = new URL(url)
    requests.push({ method: init.method, path: parsed.pathname, search: parsed.searchParams, headers: init.headers })
    const json = (body, code = 200) => new Response(JSON.stringify(body), { status: code, headers: { 'content-type': 'application/json' } })
    if (status !== 200) return json({ error: { message: 'Invalid credentials' } }, status)

    const match = /^\/v1_1\/democloud\/resources\/(image|video)\/upload$/.exec(parsed.pathname)
    if (match && init.method === 'GET') {
      const prefix = parsed.searchParams.get('prefix')
      const all = [...stored.values()].filter((file) => file.resourceType === match[1] && file.publicId.startsWith(prefix))
      const start = Number(parsed.searchParams.get('next_cursor') ?? 0)
      const page = all.slice(start, start + pageSize)
      return json({
        resources: page.map((file) => ({ public_id: file.publicId })),
        ...(start + pageSize < all.length ? { next_cursor: String(start + pageSize) } : {}),
      })
    }
    if (match && init.method === 'DELETE') {
      if (failDeletes) return json({ error: { message: 'Server error' } }, 500)
      const deleted = {}
      for (const id of parsed.searchParams.getAll('public_ids[]')) {
        deleted[id] = stored.delete(`${match[1]}:${id}`) ? 'deleted' : 'not_found'
      }
      return json({ deleted })
    }
    if (parsed.pathname.startsWith('/v1_1/democloud/folders/') && init.method === 'DELETE') return json({ deleted: [] })
    if (parsed.pathname === '/v1_1/democloud/ping') return json({ status: 'ok' })
    if (parsed.pathname === '/v1_1/democloud/config' && parsed.searchParams.get('settings') === 'true') {
      return json({ cloud_name: 'democloud', settings: { folder_mode: folderMode } })
    }
    return json({ error: { message: 'Not found' } }, 404)
  }
  return { fetch, requests, stored }
}
