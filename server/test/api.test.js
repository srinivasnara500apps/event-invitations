import { after, before, describe, test } from 'node:test'
import assert from 'node:assert/strict'
import {
  createFakeRepository,
  databaseUnavailableError,
  draftRecord,
  sampleRecord,
  startTestServer,
} from './helpers.js'

describe('GET /api/weddings/:slug', () => {
  const weddings = createFakeRepository([sampleRecord, draftRecord])
  let server

  before(async () => {
    server = await startTestServer({ weddings })
  })
  after(() => server.close())

  test('returns the published invitation content with its slug', async () => {
    const response = await fetch(`${server.baseUrl}/api/weddings/ravi-weds-sita`)
    assert.equal(response.status, 200)
    assert.match(response.headers.get('content-type'), /application\/json/)
    const body = await response.json()
    assert.equal(body.slug, 'ravi-weds-sita')
    assert.equal(body.groom.displayName, 'Ravi')
    assert.equal(body.muhurtham.datetime, '2027-02-26T10:42:00+05:30')
  })

  test('never exposes record-level fields such as status or client details', async () => {
    const body = await (await fetch(`${server.baseUrl}/api/weddings/ravi-weds-sita`)).json()
    for (const key of ['status', 'client', '_id', 'createdAt', 'updatedAt', 'publishedAt']) {
      assert.equal(key in body, false, `${key} must not be public`)
    }
    assert.equal(JSON.stringify(body).includes('90000'), false)
  })

  test('sends no-cache, noindex and security headers', async () => {
    const response = await fetch(`${server.baseUrl}/api/weddings/ravi-weds-sita`)
    assert.equal(response.headers.get('cache-control'), 'no-cache')
    assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow')
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff')
    assert.equal(response.headers.get('referrer-policy'), 'strict-origin-when-cross-origin')
    assert.equal(response.headers.get('x-powered-by'), null)
  })

  test('matches slugs case-insensitively', async () => {
    const response = await fetch(`${server.baseUrl}/api/weddings/Ravi-Weds-SITA`)
    assert.equal(response.status, 200)
    assert.equal((await response.json()).slug, 'ravi-weds-sita')
  })

  test('answers 404 for drafts exactly like unknown slugs', async () => {
    for (const slug of ['draft-wedding', 'nobody-weds-nobody']) {
      const response = await fetch(`${server.baseUrl}/api/weddings/${slug}`)
      assert.equal(response.status, 404)
      assert.deepEqual(await response.json(), {
        error: { code: 'WEDDING_NOT_FOUND', message: 'No published invitation exists at this address.' },
      })
    }
  })

  test('rejects reserved and malformed slugs without querying the database', async () => {
    const before = weddings.calls.length
    for (const slug of ['admin', 'api', 'two--hyphens', '-leading', 'with%20space', 'a'.repeat(81)]) {
      const response = await fetch(`${server.baseUrl}/api/weddings/${slug}`)
      assert.equal(response.status, 404, slug)
    }
    assert.equal(weddings.calls.length, before)
  })

  test('answers 404 JSON for unknown API endpoints', async () => {
    const response = await fetch(`${server.baseUrl}/api/unknown`)
    assert.equal(response.status, 404)
    assert.equal((await response.json()).error.code, 'NOT_FOUND')
  })
})

describe('API errors', () => {
  test('answers 503 with Retry-After when the database is unreachable', async () => {
    const server = await startTestServer({
      weddings: createFakeRepository([], { failWith: databaseUnavailableError() }),
    })
    try {
      const response = await fetch(`${server.baseUrl}/api/weddings/ravi-weds-sita`)
      assert.equal(response.status, 503)
      assert.equal(response.headers.get('retry-after'), '30')
      assert.equal((await response.json()).error.code, 'SERVICE_UNAVAILABLE')
    } finally {
      await server.close()
    }
  })

  test('answers 500 without leaking internal details on unexpected errors', async () => {
    const server = await startTestServer({
      weddings: createFakeRepository([], { failWith: new Error('secret stack detail') }),
    })
    try {
      const response = await fetch(`${server.baseUrl}/api/weddings/ravi-weds-sita`)
      assert.equal(response.status, 500)
      const text = await response.text()
      assert.equal(text.includes('secret'), false)
      assert.equal(JSON.parse(text).error.code, 'INTERNAL_ERROR')
    } finally {
      await server.close()
    }
  })
})

describe('GET /api/health', () => {
  test('reports ok when the database answers', async () => {
    const server = await startTestServer({ weddings: createFakeRepository([]) })
    try {
      const response = await fetch(`${server.baseUrl}/api/health`)
      assert.equal(response.status, 200)
      assert.deepEqual(await response.json(), { status: 'ok' })
    } finally {
      await server.close()
    }
  })

  test('reports 503 when the database does not answer', async () => {
    const server = await startTestServer({
      weddings: createFakeRepository([]),
      checkHealth: async () => {
        throw databaseUnavailableError()
      },
    })
    try {
      const response = await fetch(`${server.baseUrl}/api/health`)
      assert.equal(response.status, 503)
    } finally {
      await server.close()
    }
  })
})
