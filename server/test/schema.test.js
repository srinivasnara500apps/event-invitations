import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { isBlank, link, list, number, object, phone, sanitize, text } from '../lib/schema.js'
import { createWeddingContent, sanitizeRecordDetails, sanitizeWeddingContent } from '../lib/weddingContent.js'
import { checkPasswordStrength, hashPassword, verifyAgainstDecoy, verifyPassword } from '../lib/password.js'
import { createRateLimiter } from '../lib/rateLimiter.js'
import { slugify } from '../lib/slug.js'

const essentials = {
  groom: { displayName: 'Ravi' },
  bride: { displayName: 'Sita' },
  muhurtham: { datetime: '2027-02-26T10:42:00+05:30' },
}

describe('schema rules', () => {
  test('text trims, keeps inner spacing, folds line breaks unless multiline, and limits length', () => {
    assert.equal(sanitize(text(), '  a  ॥  b ').value, 'a  ॥  b')
    assert.equal(sanitize(text(), 'one\ntwo').value, 'one two')
    assert.equal(sanitize(text({ multiline: true }), 'one\r\ntwo ').value, 'one\ntwo')
    assert.equal(sanitize(text(), 'a\u0000b').value, 'ab')
    assert.equal(sanitize(text(), '   ').value, undefined)
    assert.match(sanitize(text({ max: 3 }), 'abcd').errors[0].message, /under 3 characters/)
    assert.equal(sanitize(text(), 42).errors[0].message, 'Must be text.')
  })

  test('numbers must be real numbers in range', () => {
    assert.equal(sanitize(number({ min: 0, max: 1 }), 0.5).value, 0.5)
    assert.equal(sanitize(number(), '').value, undefined)
    assert.equal(sanitize(number(), '5').errors[0].message, 'Must be a number.')
    assert.equal(sanitize(number({ integer: true }), 1.5).errors[0].message, 'Must be a whole number.')
    assert.match(sanitize(number({ min: 0, max: 1 }), 2).errors[0].message, /between 0 and 1/)
  })

  test('links allow https, http and site paths only', () => {
    assert.equal(sanitize(link(), '/images/a.jpg').value, '/images/a.jpg')
    assert.equal(sanitize(link(), 'https://res.cloudinary.com/x/a.jpg').value, 'https://res.cloudinary.com/x/a.jpg')
    for (const bad of ['javascript:alert(1)', 'data:text/html,x', '//evil.example/a.jpg', 'images/a.jpg', 'ftp://x/a']) {
      assert.equal(sanitize(link(), bad).errors.length, 1, bad)
    }
    assert.equal(sanitize(link({ hosts: ['google.com'] }), 'https://www.google.com/maps/embed?pb=1').errors.length, 0)
    // Things the page loads must be https (the Content-Security-Policy blocks http); links to open may be http.
    assert.equal(sanitize(link({ secure: true }), 'http://example.com/song.mp3').errors.length, 1)
    assert.equal(sanitize(link({ secure: true }), 'https://example.com/song.mp3').errors.length, 0)
    assert.equal(sanitize(link({ secure: true }), '/audio/song.mp3').errors.length, 0)
    assert.equal(sanitize(link(), 'http://example.com/page').errors.length, 0)
    assert.equal(sanitize(link({ hosts: ['google.com'] }), 'https://google.com.evil.example/x').errors.length, 1)
  })

  test('phone numbers are stored as digits with the country code', () => {
    assert.equal(sanitize(phone(), '+91 98765-43210').value, '919876543210')
    assert.equal(sanitize(phone(), 'call me').errors.length, 1)
    assert.equal(sanitize(phone(), '12345').errors.length, 1)
  })

  test('objects drop unknown keys, and lists drop blank rows', () => {
    const rule = object({ name: text(), tags: list(text()) })
    assert.deepEqual(sanitize(rule, { name: 'x', $where: 'evil', 'a.b': 1, tags: ['a', '', '  ', 'b'] }).value, {
      name: 'x',
      tags: ['a', 'b'],
    })
    assert.equal(sanitize(rule, { name: '', tags: [] }).value, undefined)
  })

  test('a blank optional object is dropped, a partly filled one must be complete', () => {
    const rule = object({ photo: object({ src: link({ required: true }), alt: text() }) })
    assert.equal(sanitize(rule, { photo: { src: '', alt: '' } }).errors.length, 0)
    assert.deepEqual(sanitize(rule, { photo: { src: '', alt: 'A smiling couple' } }).errors, [
      { path: 'photo.src', message: 'This field is required.' },
    ])
  })

  test('isBlank treats false, empty text, empty lists and empty objects as blank', () => {
    for (const value of [undefined, null, '', '  ', false, [], {}, { a: '', b: [] }]) assert.equal(isBlank(value), true)
    for (const value of [0, 'x', true, ['x'], { a: 'x' }]) assert.equal(isBlank(value), false)
  })
})

describe('wedding content', () => {
  test('new-wedding template content is valid', () => {
    const content = createWeddingContent({ groomName: 'Ravi', brideName: 'Sita', datetime: '2027-03-01T09:00:00+05:30' })
    assert.deepEqual(sanitizeWeddingContent(content).errors, [])
  })

  test('errors point at the form row the person filled, even after blank rows', () => {
    const { content, errors } = sanitizeWeddingContent({
      ...essentials,
      functions: [
        { id: 'blank-row' },
        { name: 'Haldi', start: '2027-02-24T10:00:00+05:30', end: '2027-02-24T09:00:00+05:30', icon: 'rocket' },
      ],
    })
    assert.deepEqual(errors, [
      { path: 'functions.1.icon', message: 'Choose one of: turmeric, henna, umbrella, kalash, diya, cake, gift, bell, home.' },
      { path: 'functions.1.end', message: 'The end must be after the start.' },
    ])
    assert.equal(content.functions.length, 1)
  })

  test('time zones are validated but kept exactly as entered', () => {
    assert.equal(sanitizeWeddingContent({ ...essentials, timeZone: 'Asia/Kolkata' }).content.timeZone, 'Asia/Kolkata')
    assert.equal(sanitizeWeddingContent({ ...essentials, timeZone: 'Mars/Base' }).errors[0].path, 'timeZone')
  })

  test('song links are accepted as the music address, as are music files', () => {
    for (const src of [
      'https://youtu.be/GlxnC1rfz4E',
      'https://www.youtube.com/watch?v=GlxnC1rfz4E',
      'https://www.jiosaavn.com/song/x/abc',
      'https://example.com/song.mp3',
      'https://res.cloudinary.com/x/video/upload/v1/a/song.mp3',
      '/audio/song.mp3',
    ]) {
      assert.deepEqual(sanitizeWeddingContent({ ...essentials, music: { src } }).errors, [], src)
    }
    // Music is loaded by the page, so it must still be https.
    assert.equal(sanitizeWeddingContent({ ...essentials, music: { src: 'http://youtu.be/GlxnC1rfz4E' } }).errors[0].path, 'music.src')
  })

  test('only Google Maps may be embedded, and gallery items get ids and a category', () => {
    const { content, errors } = sanitizeWeddingContent({
      ...essentials,
      venue: { name: 'Hall', mapEmbedUrl: 'https://evil.example/frame' },
      gallery: [{ src: '/a.jpg' }, { id: 'same', src: '/b.jpg' }, { id: 'same', src: '/c.jpg' }],
    })
    assert.deepEqual(errors.map((e) => e.path), ['venue.mapEmbedUrl'])
    assert.equal(content.gallery[0].category, 'couple')
    assert.equal(new Set(content.gallery.map((g) => g.id)).size, 3)
  })

  test('record details: client contact and notes', () => {
    assert.deepEqual(sanitizeRecordDetails({ client: { name: ' Anil ', phone: '+91 90000 11111' }, notes: 'Wants gold theme' }), {
      details: { client: { name: 'Anil', phone: '919000011111' }, notes: 'Wants gold theme' },
      errors: [],
    })
    assert.equal(sanitizeRecordDetails({ client: { email: 'not-an-email' } }).errors[0].path, 'client.email')
  })

  test('slugify builds links from names', () => {
    assert.equal(slugify('Sai Krishna weds Śrī Lakshmi'), 'sai-krishna-weds-sri-lakshmi')
    assert.equal(slugify('  Ravi & Sita!! '), 'ravi-sita')
    assert.equal(slugify('admin'), 'wedding')
  })
})

describe('passwords', () => {
  test('hash and verify', async () => {
    const hash = await hashPassword('correct horse battery')
    assert.match(hash, /^scrypt\$32768\$8\$3\$/)
    assert.equal(await verifyPassword('correct horse battery', hash), true)
    assert.equal(await verifyPassword('correct horse batterY', hash), false)
    assert.equal(await verifyPassword('anything', 'not-a-hash'), false)
    assert.notEqual(await hashPassword('correct horse battery'), hash, 'each hash uses a fresh salt')
    assert.equal(await verifyAgainstDecoy('anything'), false)
  })

  test('strength rules', () => {
    assert.match(checkPasswordStrength('short'), /at least 10/)
    assert.match(checkPasswordStrength('aaaaaaaaaaaa'), /repetitive/)
    assert.equal(checkPasswordStrength('a-good-long-password'), '')
  })
})

describe('rate limiter', () => {
  test('blocks after the limit until the window passes', () => {
    let now = 0
    const limiter = createRateLimiter({ max: 3, windowMs: 1000, now: () => now })
    for (let i = 0; i < 3; i += 1) {
      assert.equal(limiter.blockedFor('ip'), 0)
      limiter.hit('ip')
    }
    assert.equal(limiter.blockedFor('ip'), 1)
    assert.equal(limiter.blockedFor('other'), 0)
    now = 1001
    assert.equal(limiter.blockedFor('ip'), 0)
    limiter.hit('ip')
    limiter.reset('ip')
    assert.equal(limiter.blockedFor('ip'), 0)
  })
})
