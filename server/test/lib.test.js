import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeSlug } from '../lib/slug.js'
import { isIsoDateTime, sanitizeWeddingContent, toPublicWedding } from '../lib/weddingContent.js'
import { describeWedding, escapeHtml, injectHead, toAbsoluteUrl, META_END, META_START } from '../lib/pageMeta.js'
import { readConfig } from '../config.js'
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

describe('readConfig', () => {
  test('development defaults to a local database', () => {
    const config = readConfig({ isProduction: false, env: {} })
    assert.equal(config.mongoUri, 'mongodb://127.0.0.1:27017')
    assert.equal(config.mongoDbName, 'andhra_wedding')
    assert.equal(config.port, 3000)
    assert.equal(config.trustProxy, false)
  })

  test('production requires MONGODB_URI', () => {
    assert.throws(() => readConfig({ isProduction: true, env: {} }), /MONGODB_URI is not set/)
  })

  test('validates and normalises values', () => {
    const config = readConfig({
      isProduction: true,
      env: { MONGODB_URI: 'mongodb://db', PUBLIC_SITE_URL: 'https://invites.example.com/', PORT: '8080', TRUST_PROXY: '1' },
    })
    assert.equal(config.publicSiteUrl, 'https://invites.example.com')
    assert.equal(config.port, 8080)
    assert.equal(config.trustProxy, 1)
    assert.throws(() => readConfig({ isProduction: false, env: { PORT: 'abc' } }), /PORT/)
    assert.throws(() => readConfig({ isProduction: false, env: { PUBLIC_SITE_URL: 'invites.example.com' } }), /PUBLIC_SITE_URL/)
    assert.throws(() => readConfig({ isProduction: false, env: { PUBLIC_SITE_URL: 'ftp://x.test' } }), /PUBLIC_SITE_URL/)
  })
})
