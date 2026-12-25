import { after, before, describe, test } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { once } from 'node:events'
import { randomBytes } from 'node:crypto'
import { connectToDatabase } from '../db.js'
import { hashPassword } from '../lib/password.js'
import { createStaffRepository } from '../repositories/staffRepository.js'
import { createWeddingRepository } from '../repositories/weddingRepository.js'
import { createServerlessHandler, readServerlessConfig } from '../serverless.js'
import { createSilentLogger, sampleRecord, TEMPLATE, TEST_DATABASE_URL } from './helpers.js'

const DATABASE_URL = 'postgresql://postgres.abc:secret@aws-1-eu-west-2.pooler.supabase.com:6543/postgres'

async function serve(handler) {
  const server = http.createServer(handler)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return {
    baseUrl: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  }
}

describe('serverless settings', () => {
  test('trusts the host proxy, and uses the production address on Vercel', () => {
    const plain = readServerlessConfig({ DATABASE_URL })
    assert.equal(plain.trustProxy, 1)
    assert.equal(plain.publicSiteUrl, '')

    const vercel = readServerlessConfig({ DATABASE_URL, VERCEL_ENV: 'production', VERCEL_PROJECT_PRODUCTION_URL: 'invites.example.com' })
    assert.equal(vercel.publicSiteUrl, 'https://invites.example.com')
    assert.equal(readServerlessConfig({ DATABASE_URL, VERCEL_ENV: 'preview', VERCEL_PROJECT_PRODUCTION_URL: 'x.example.com' }).publicSiteUrl, '')

    const chosen = readServerlessConfig({
      DATABASE_URL,
      TRUST_PROXY: '2',
      PUBLIC_SITE_URL: 'https://mine.example.com',
      VERCEL_ENV: 'production',
      VERCEL_PROJECT_PRODUCTION_URL: 'invites.example.com',
    })
    assert.equal(chosen.trustProxy, 2)
    assert.equal(chosen.publicSiteUrl, 'https://mine.example.com')
    assert.equal(readServerlessConfig({ DATABASE_URL, TRUST_PROXY: '' }).trustProxy, 1, 'an empty value counts as unset')
  })
})

describe('serverless handler without a database', () => {
  test('answers "temporarily unavailable" and tries again on the next request', async () => {
    let attempts = 0
    const logger = createSilentLogger()
    const handler = createServerlessHandler({
      env: { DATABASE_URL },
      readTemplate: async () => TEMPLATE,
      logger,
      connect: async () => {
        attempts += 1
        throw Object.assign(new Error('connect ECONNREFUSED'), { code: 'ECONNREFUSED' })
      },
    })
    const server = await serve(handler)
    try {
      const api = await fetch(`${server.baseUrl}/api/health`)
      assert.equal(api.status, 503)
      assert.equal(api.headers.get('retry-after'), '30')
      assert.equal((await api.json()).error.code, 'SERVICE_UNAVAILABLE')

      const page = await fetch(`${server.baseUrl}/ravi-weds-sita`)
      assert.equal(page.status, 503)
      assert.match(await page.text(), /temporarily unavailable/)
      assert.equal(attempts, 2, 'each request tries to connect again')

      const logged = logger.entries.error.flat().join(' ')
      assert.match(logged, /Could not connect/)
      assert.equal(logged.includes('secret'), false, 'the password is never logged')
    } finally {
      await server.close()
    }
  })

  test('a missing DATABASE_URL is reported in the log', async () => {
    const logger = createSilentLogger()
    const handler = createServerlessHandler({ env: {}, readTemplate: async () => TEMPLATE, logger })
    const server = await serve(handler)
    try {
      assert.equal((await fetch(`${server.baseUrl}/`)).status, 503)
      assert.match(logger.entries.error.flat().join(' '), /DATABASE_URL is not set/)
    } finally {
      await server.close()
    }
  })
})

describe('serverless handler (Postgres)', { skip: TEST_DATABASE_URL ? false : 'set TEST_DATABASE_URL to run' }, () => {
  const schema = `test_${randomBytes(6).toString('hex')}`
  let setup
  let handler
  let server

  before(async () => {
    setup = await connectToDatabase({ databaseUrl: TEST_DATABASE_URL, databaseSchema: schema })
    await createWeddingRepository(setup).save(sampleRecord)
    await createStaffRepository(setup).create({ email: 'asha@example.com', name: 'Asha', role: 'admin', passwordHash: await hashPassword('asha-password-123') })
    handler = createServerlessHandler({
      env: { DATABASE_URL: TEST_DATABASE_URL, DATABASE_SCHEMA: schema, VERCEL_ENV: 'production', VERCEL_PROJECT_PRODUCTION_URL: 'invites.example.com' },
      readTemplate: async () => TEMPLATE,
      logger: createSilentLogger(),
    })
    server = await serve(handler)
  })

  after(async () => {
    await server?.close()
    await handler?.close()
    if (setup) {
      await setup.sql`drop schema if exists ${setup.sql(schema)} cascade`
      await setup.close()
    }
  })

  test('serves invitation pages with their link preview, and the API', async () => {
    const page = await fetch(`${server.baseUrl}/${sampleRecord.slug}`)
    assert.equal(page.status, 200)
    const html = await page.text()
    assert.match(html, /Ravi/)
    assert.match(html, /https:\/\/invites\.example\.com\/ravi-weds-sita/, 'links use the production address')
    assert.equal(page.headers.get('cache-control'), 'no-cache')

    assert.equal((await fetch(`${server.baseUrl}/api/health`)).status, 200)
    assert.equal((await (await fetch(`${server.baseUrl}/api/weddings/${sampleRecord.slug}`)).json()).groom.displayName, 'Ravi')
    assert.equal((await fetch(`${server.baseUrl}/missing-couple`)).status, 404)
  })

  test('staff sign in, with a secure cookie', async () => {
    const response = await fetch(`${server.baseUrl}/api/admin/session`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: server.baseUrl, 'x-forwarded-proto': 'https' },
      body: JSON.stringify({ email: 'asha@example.com', password: 'asha-password-123' }),
    })
    assert.equal(response.status, 200)
    const cookie = response.headers.getSetCookie().find((value) => value.startsWith('wi_admin='))
    assert.match(cookie, /; Secure/)
    assert.match(cookie, /HttpOnly/)
  })
})
