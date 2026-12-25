import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeSlug } from '../lib/slug.js'
import { isIsoDateTime, sanitizeWeddingContent, toPublicWedding } from '../lib/weddingContent.js'
import { describeWedding, escapeHtml, injectHead, toAbsoluteUrl, META_END, META_START } from '../lib/pageMeta.js'
import { readConfig } from '../config.js'
import { describeConnectionError, isDatabaseUnavailable, redactUri } from '../db.js'
import { toRecordId } from '../repositories/staffRepository.js'
import sampleSeed from '../seed/weddings/sai-krishna-weds-sri-lakshmi.js'

describe('normalizeSlug', () => {
  test('accepts and canonicalises valid slugs', () => {
    assert.equal(normalizeSlug('sai-krishna-weds-sri-lakshmi'), 'sai-krishna-weds-sri-lakshmi')
    assert.equal(normalizeSlug('  Ravi-Weds-Sita '), 'ravi-weds-sita')
    assert.equal(normalizeSlug('ravi-sita-2027'), 'ravi-sita-2027')
  })

  test('rejects malformed, overlong and reserved values', () => {
    for (const value of ['', '-a', 'a-', 'a--b', 'a_b', 'a b', 'a/b', 'café', 'a'.repeat(81), 'admin', 'API', null, 42]) {
      assert.equal(normalizeSlug(value), null, String(value))
    }
  })
})

describe('sanitizeWeddingContent (essentials)', () => {
  test('the bundled sample wedding is valid', () => {
    assert.deepEqual(sanitizeWeddingContent(sampleSeed.content).errors, [])
    assert.equal(normalizeSlug(sampleSeed.slug), sampleSeed.slug)
    assert.equal(sampleSeed.status, 'published')
  })

  test('reports missing names and an unusable muhurtham, and drops unknown fields', () => {
    const { content, errors } = sanitizeWeddingContent({
      groom: {},
      bride: { displayName: '  ' },
      muhurtham: { datetime: '2027-02-26 10:42' },
      slug: 'x',
    })
    assert.deepEqual(
      errors.map((e) => e.path),
      ['groom.displayName', 'bride.displayName', 'muhurtham.datetime'],
    )
    assert.equal('slug' in content, false)
  })

  test('rejects non-objects', () => {
    assert.deepEqual(sanitizeWeddingContent(null).errors.map((e) => e.path), [
      'groom.displayName',
      'bride.displayName',
      'muhurtham.datetime',
    ])
    assert.deepEqual(sanitizeWeddingContent([]).errors, [{ path: '', message: 'Has the wrong format.' }])
  })

  test('requires an explicit UTC offset on date-times', () => {
    assert.equal(isIsoDateTime('2027-02-26T10:42:00+05:30'), true)
    assert.equal(isIsoDateTime('2027-02-26T05:12:00Z'), true)
    assert.equal(isIsoDateTime('2027-02-26T10:42:00'), false)
    assert.equal(isIsoDateTime('2027-02-30T10:42:00+05:30'), false)
    assert.equal(isIsoDateTime('2028-02-29T10:42:00+05:30'), true)
    assert.equal(isIsoDateTime('2027-13-01T10:42:00+05:30'), false)
    assert.equal(isIsoDateTime('2027-02-26T25:00:00+05:30'), false)
    assert.equal(isIsoDateTime('not a date'), false)
  })
})

describe('toPublicWedding', () => {
  test('returns only the content plus the slug', () => {
    const record = { _id: 1, slug: 'a-b', status: 'published', client: { phone: '1' }, content: { groom: { displayName: 'A' } } }
    assert.deepEqual(toPublicWedding(record), { groom: { displayName: 'A' }, slug: 'a-b' })
  })

  test('the record slug wins over any slug inside the content', () => {
    assert.equal(toPublicWedding({ slug: 'real', content: { slug: 'fake' } }).slug, 'real')
  })

  test('returns null for missing records', () => {
    assert.equal(toPublicWedding(null), null)
    assert.equal(toPublicWedding({ slug: 'a' }), null)
  })
})

describe('page meta helpers', () => {
  test('escapeHtml escapes every HTML-significant character', () => {
    assert.equal(escapeHtml(`<a href="x">'&'</a>`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;')
    assert.equal(escapeHtml(undefined), '')
  })

  test('describeWedding prefers the meta block and otherwise builds text from the couple and date', () => {
    const base = { groom: { displayName: 'Ravi' }, bride: { displayName: 'Sita' }, muhurtham: { datetime: '2027-02-26T22:30:00+05:30' } }
    assert.deepEqual(describeWedding({ ...base, meta: { title: ' Custom ', description: 'Desc' } }), { title: 'Custom', description: 'Desc' })
    assert.deepEqual(describeWedding(base), {
      title: 'Ravi weds Sita · Wedding Invitation',
      description: 'You are warmly invited to the wedding of Ravi and Sita on Friday, 26 February 2027.',
    })
    // The date is shown in the wedding's time zone, not the server's.
    assert.match(describeWedding({ ...base, timeZone: 'America/New_York' }).description, /Friday, 26 February 2027/)
    assert.match(describeWedding({ ...base, muhurtham: { datetime: '2027-02-26T23:30:00-05:00' } }).description, /Saturday, 27 February 2027/)
    assert.equal(describeWedding({ groom: {}, bride: {} }).description, 'You are warmly invited to the wedding.')
  })

  test('toAbsoluteUrl resolves relative paths and refuses non-http schemes', () => {
    assert.equal(toAbsoluteUrl('/images/a.jpg', 'https://x.test'), 'https://x.test/images/a.jpg')
    assert.equal(toAbsoluteUrl('https://res.cloudinary.com/demo/a.jpg', 'https://x.test'), 'https://res.cloudinary.com/demo/a.jpg')
    assert.equal(toAbsoluteUrl('javascript:alert(1)', 'https://x.test'), '')
    assert.equal(toAbsoluteUrl('data:image/png;base64,AAA', 'https://x.test'), '')
    assert.equal(toAbsoluteUrl('', 'https://x.test'), '')
    assert.equal(toAbsoluteUrl(undefined, 'https://x.test'), '')
  })

  test('injectHead replaces only the marked block', () => {
    const template = `<head>${META_START}<title>Old</title>${META_END}<link rel="icon"></head>`
    const result = injectHead(template, '<title>New</title>')
    assert.match(result, /<title>New<\/title>/)
    assert.equal(result.includes('Old'), false)
    assert.match(result, /<link rel="icon">/)
    assert.equal(injectHead('<head></head>', '<title>New</title>'), '<head></head>')
  })
})

const DATABASE_URL = 'postgresql://postgres.abc:secret@aws-0-ap-south-1.pooler.supabase.com:5432/postgres'

describe('readConfig', () => {
  test('defaults', () => {
    const config = readConfig({ isProduction: false, env: { DATABASE_URL } })
    assert.equal(config.databaseUrl, DATABASE_URL)
    assert.equal(config.databaseSchema, 'event_invitations')
    assert.equal(config.port, 3000)
    assert.equal(config.trustProxy, false)
  })

  test('DATABASE_URL is required, in development too', () => {
    assert.throws(() => readConfig({ isProduction: true, env: {} }), /DATABASE_URL is not set/)
    assert.throws(() => readConfig({ isProduction: false, env: {} }), /DATABASE_URL is not set/)
    assert.throws(() => readConfig({ isProduction: false, env: { DATABASE_URL: 'mongodb://127.0.0.1:27017' } }), /postgresql:\/\//)
  })

  test('DATABASE_SCHEMA must be a plain name', () => {
    assert.equal(readConfig({ isProduction: false, env: { DATABASE_URL, DATABASE_SCHEMA: 'invites_2' } }).databaseSchema, 'invites_2')
    for (const bad of ['Invites', 'a-b', 'a.b', '1abc', 'x"; drop table y']) {
      assert.throws(() => readConfig({ isProduction: false, env: { DATABASE_URL, DATABASE_SCHEMA: bad } }), /DATABASE_SCHEMA/)
    }
  })

  test('validates and normalises values', () => {
    const config = readConfig({
      isProduction: true,
      env: { DATABASE_URL, PUBLIC_SITE_URL: 'https://invites.example.com/', PORT: '8080', TRUST_PROXY: '1' },
    })
    assert.equal(config.publicSiteUrl, 'https://invites.example.com')
    assert.equal(config.port, 8080)
    assert.equal(config.trustProxy, 1)
    assert.throws(() => readConfig({ isProduction: false, env: { DATABASE_URL, PORT: 'abc' } }), /PORT/)
    assert.throws(() => readConfig({ isProduction: false, env: { DATABASE_URL, PUBLIC_SITE_URL: 'invites.example.com' } }), /PUBLIC_SITE_URL/)
    assert.throws(() => readConfig({ isProduction: false, env: { DATABASE_URL, PUBLIC_SITE_URL: 'ftp://x.test' } }), /PUBLIC_SITE_URL/)
  })
})

describe('database helpers', () => {
  test('isDatabaseUnavailable tells outages from bugs', () => {
    for (const code of ['ECONNREFUSED', 'ENOTFOUND', 'CONNECT_TIMEOUT', 'CONNECTION_CLOSED', '57P03', '08006', '53300']) {
      assert.equal(isDatabaseUnavailable({ code }), true, code)
    }
    for (const error of [{ code: '23505' }, { code: '42P01' }, new TypeError('x'), null, { code: 11000 }]) {
      assert.equal(isDatabaseUnavailable(error), false)
    }
  })

  test('connection errors never print the password', () => {
    assert.equal(redactUri(DATABASE_URL), 'postgresql://***@aws-0-ap-south-1.pooler.supabase.com:5432/postgres')
    const message = describeConnectionError(Object.assign(new Error('password authentication failed'), { code: '28P01' }), DATABASE_URL)
    assert.equal(message.includes('secret'), false)
    assert.match(message, /password in DATABASE_URL is wrong/)
    assert.match(describeConnectionError({ code: 'ENETUNREACH', message: 'x' }, DATABASE_URL), /Session pooler/)
  })

  test('toRecordId accepts UUIDs and imported MongoDB ids only', () => {
    assert.equal(toRecordId('0f8fad5b-d9cb-469f-a165-70867728950e'), '0f8fad5b-d9cb-469f-a165-70867728950e')
    assert.equal(toRecordId('65A1B2C3D4E5F60718293A4B'), '65a1b2c3d4e5f60718293a4b')
    for (const bad of ['new', '', '123', '0f8fad5b-d9cb-469f-a165-70867728950', "1' or '1'='1", null, 42]) {
      assert.equal(toRecordId(bad), null)
    }
  })
})
