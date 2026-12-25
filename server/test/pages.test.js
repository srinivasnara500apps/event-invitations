import { after, before, describe, test } from 'node:test'
import assert from 'node:assert/strict'
import {
  createFakeRepository,
  createSilentLogger,
  databaseUnavailableError,
  draftRecord,
  sampleRecord,
  startTestServer,
} from './helpers.js'
import { matchPage } from '../routes/pages.js'

const hostileRecord = {
  slug: 'hostile-wedding',
  status: 'published',
  content: {
    groom: { displayName: '</title><script>alert(1)</script>' },
    bride: { displayName: 'Sita "the" <b>bride</b>' },
    muhurtham: { datetime: '2027-02-26T10:42:00+05:30' },
    meta: {
      description: '"><img src=x onerror=alert(2)>',
      image: { src: 'javascript:alert(3)' },
    },
  },
}

const birthdayRecord = {
  slug: 'aarav-1st-birthday',
  status: 'published',
  content: {
    eventType: 'birthday',
    host: { displayName: 'Aarav', title: '1st Birthday' },
    // Left over from when it was a wedding: never sent to guests.
    groom: { displayName: 'Old groom name' },
    muhurtham: { datetime: '2027-04-10T18:00:00+05:30' },
  },
}

function embeddedElement(html) {
  const match = html.match(/<script type="application\/json" id="initial-wedding" data-key="([^"]*)">([\s\S]*?)<\/script>/)
  return match ? { key: match[1], data: JSON.parse(match[2]) } : undefined
}

function embeddedData(html) {
  return embeddedElement(html)?.data
}

function metaContent(html, property) {
  const match = html.match(new RegExp(`<meta (?:property|name)="${property}" content="([^"]*)" />`))
  return match?.[1]
}

describe('invitation pages', () => {
  let server

  before(async () => {
    server = await startTestServer({
      weddings: createFakeRepository([sampleRecord, draftRecord, hostileRecord, birthdayRecord]),
      publicSiteUrl: 'https://invites.example.com',
    })
  })
  after(() => server.close())

  test('other event types get titles and previews for their occasion', async () => {
    const html = await (await fetch(`${server.baseUrl}/aarav-1st-birthday`)).text()
    assert.match(html, /<title>1st Birthday · Aarav · Birthday Invitation<\/title>/)
    assert.equal(metaContent(html, 'og:description'), 'You are warmly invited to the 1st Birthday of Aarav on Saturday, 10 April 2027.')
    const data = embeddedData(html)
    assert.equal(data.host.displayName, 'Aarav')
    assert.equal('groom' in data, false, 'names of another type stay private')
    assert.doesNotMatch(html, /Old groom name/)
  })

  test('a published invitation gets its own title, link preview and embedded data', async () => {
    const response = await fetch(`${server.baseUrl}/ravi-weds-sita`)
    const policy = response.headers.get('content-security-policy')
    assert.match(policy, /script-src 'self' https:\/\/www\.youtube\.com;/, 'only the site\'s own scripts and YouTube\'s player API run')
    assert.match(policy, /frame-ancestors 'self'/)
    assert.doesNotMatch(policy, /ws:/, 'no hot-reload allowance in production')
    assert.equal(response.status, 200)
    assert.match(response.headers.get('content-type'), /text\/html/)
    assert.equal(response.headers.get('cache-control'), 'no-cache')
    assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow')

    const html = await response.text()
    assert.match(html, /<title>Ravi weds Sita · Wedding Invitation<\/title>/)
    assert.equal(metaContent(html, 'og:title'), 'Ravi weds Sita · Wedding Invitation')
    assert.equal(metaContent(html, 'og:description'), 'You are warmly invited to the wedding of Ravi and Sita on Friday, 26 February 2027.')
    assert.equal(metaContent(html, 'og:url'), 'https://invites.example.com/ravi-weds-sita')
    assert.equal(metaContent(html, 'og:image'), 'https://invites.example.com/images/share.jpg')
    assert.equal(metaContent(html, 'og:image:width'), '1200')
    assert.equal(metaContent(html, 'og:image:alt'), 'Ravi &amp; Sita')
    assert.equal(metaContent(html, 'twitter:card'), 'summary_large_image')
    assert.deepEqual(embeddedElement(html), { key: 'slug:ravi-weds-sita', data: { ...sampleRecord.content, slug: 'ravi-weds-sita' } })
    assert.equal(html.includes('90000'), false, 'record-level client details must not be embedded')
    // The default block is replaced, not duplicated.
    assert.equal(html.match(/<title>/g).length, 1)
    assert.equal(html.includes('content="Wedding Invitation"'), false)
  })

  test('upper-case and trailing-slash links resolve to the canonical address', async () => {
    const html = await (await fetch(`${server.baseUrl}/Ravi-Weds-Sita/`)).text()
    assert.equal(metaContent(html, 'og:url'), 'https://invites.example.com/ravi-weds-sita')
  })

  test('unknown and unpublished weddings get 404 with the default tags and no data', async () => {
    for (const path of ['/draft-wedding', '/nobody-weds-nobody']) {
      const response = await fetch(`${server.baseUrl}${path}`)
      assert.equal(response.status, 404, path)
      const html = await response.text()
      assert.match(html, /<title>Wedding Invitation<\/title>/)
      assert.equal(embeddedData(html), undefined)
      assert.equal(html.includes('Draft'), false)
    }
  })

  test('the home page is served with the default tags and stays indexable', async () => {
    const response = await fetch(`${server.baseUrl}/`)
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('x-robots-tag'), null)
    assert.match(await response.text(), /<title>Wedding Invitation<\/title>/)
  })

  test('other page addresses get the app with a 404 status', async () => {
    for (const path of ['/a/b', '/api-docs/x', '/no_underscores', '/preview/too-short']) {
      const response = await fetch(`${server.baseUrl}${path}`)
      assert.equal(response.status, 404, path)
      assert.match(response.headers.get('content-type'), /text\/html/)
    }
  })

  test('a missing file gets a plain 404, never the HTML page', async () => {
    for (const path of ['/images/missing.jpg', '/audio/missing.mp3', '/ravi-weds-sita.js']) {
      const response = await fetch(`${server.baseUrl}${path}`)
      assert.equal(response.status, 404, path)
      assert.match(response.headers.get('content-type'), /text\/plain/)
    }
  })

  test('/index.html redirects to the home page instead of exposing the raw template', async () => {
    const response = await fetch(`${server.baseUrl}/index.html`, { redirect: 'manual' })
    assert.equal(response.status, 301)
    assert.equal(response.headers.get('location'), '/')
  })

  test('malformed addresses get 400, not a server error', async () => {
    const page = await fetch(`${server.baseUrl}/%E0%A4`)
    assert.ok(page.status === 400 || page.status === 404, `page status ${page.status}`)
    const api = await fetch(`${server.baseUrl}/api/weddings/%E0%A4`)
    assert.equal(api.status, 400)
    assert.equal((await api.json()).error.code, 'BAD_REQUEST')
  })

  test('only GET and HEAD are served', async () => {
    const head = await fetch(`${server.baseUrl}/ravi-weds-sita`, { method: 'HEAD' })
    assert.equal(head.status, 200)
    const post = await fetch(`${server.baseUrl}/ravi-weds-sita`, { method: 'POST' })
    assert.equal(post.status, 404)
  })

  test('wedding text is escaped and unsafe image addresses are dropped', async () => {
    const html = await (await fetch(`${server.baseUrl}/hostile-wedding`)).text()
    assert.equal(html.includes('<script>alert'), false)
    assert.equal(html.includes('<img src=x'), false)
    assert.equal(html.includes('<b>'), false)
    // The unsafe address may exist as inert text inside the embedded JSON, but never as an attribute value.
    assert.equal(/="javascript:/.test(html), false)
    assert.match(html, /&lt;\/title&gt;&lt;script&gt;alert\(1\)&lt;\/script&gt;/)
    assert.equal(metaContent(html, 'og:description'), '&quot;&gt;&lt;img src=x onerror=alert(2)&gt;')
    assert.equal(metaContent(html, 'og:image'), undefined)
    assert.equal(metaContent(html, 'twitter:card'), 'summary')
    // The embedded JSON cannot close its <script> element, yet reads back exactly.
    assert.equal(html.match(/<\/script>/g).length, 1)
    assert.equal(embeddedData(html).groom.displayName, '</title><script>alert(1)</script>')
  })
})

describe('admin pages and client previews', () => {
  let server
  const token = draftRecord.previewToken

  before(async () => {
    server = await startTestServer({
      weddings: createFakeRepository([sampleRecord, draftRecord, { ...draftRecord, slug: 'old', status: 'archived', previewToken: 'archived-preview-token-0123456789' }]),
      publicSiteUrl: 'https://invites.example.com',
    })
  })
  after(() => server.close())

  test('admin pages are served (the app handles sign-in), never indexed or framed', async () => {
    for (const path of ['/admin', '/admin/', '/admin/weddings/abc']) {
      const response = await fetch(`${server.baseUrl}${path}`)
      assert.equal(response.status, 200, path)
      assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow')
      assert.equal(response.headers.get('x-frame-options'), 'DENY')
      assert.match(response.headers.get('content-security-policy'), /frame-ancestors 'none'/)
      const html = await response.text()
      assert.match(html, /<title>Wedding Invitation<\/title>/)
      assert.equal(embeddedElement(html), undefined)
    }
  })

  test('a preview link shows a draft with its own tags and embedded preview data', async () => {
    const response = await fetch(`${server.baseUrl}/preview/${token}`)
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow')
    assert.equal(response.headers.get('x-frame-options'), 'DENY')
    assert.match(response.headers.get('content-security-policy'), /frame-ancestors 'none'/)
    const html = await response.text()
    assert.match(html, /<title>Preview · Draft weds Only · Wedding Invitation<\/title>/)
    assert.equal(metaContent(html, 'og:url'), `https://invites.example.com/preview/${token}`)
    assert.deepEqual(embeddedElement(html), {
      key: `preview:${token}`,
      data: { status: 'draft', wedding: { ...draftRecord.content, slug: 'draft-wedding' } },
    })
  })

  test('unknown and archived preview links get 404', async () => {
    for (const path of ['/preview/unknown-token-0123456789abcdef', '/preview/archived-preview-token-0123456789']) {
      const response = await fetch(`${server.baseUrl}${path}`)
      assert.equal(response.status, 404, path)
      assert.equal(embeddedElement(await response.text()), undefined)
    }
  })

  test('the preview API returns the status and the public wedding data only', async () => {
    const response = await fetch(`${server.baseUrl}/api/preview/${token}`)
    assert.equal(response.status, 200)
    const body = await response.json()
    assert.deepEqual(Object.keys(body).sort(), ['status', 'wedding'])
    assert.equal(body.status, 'draft')
    assert.equal(body.wedding.slug, 'draft-wedding')
    assert.equal('previewToken' in body.wedding, false)

    const missing = await fetch(`${server.baseUrl}/api/preview/unknown-token-0123456789abcdef`)
    assert.equal(missing.status, 404)
    assert.equal((await missing.json()).error.code, 'PREVIEW_NOT_FOUND')
  })

  test('drafts stay hidden at their public address', async () => {
    assert.equal((await fetch(`${server.baseUrl}/draft-wedding`)).status, 404)
    assert.equal((await fetch(`${server.baseUrl}/api/weddings/draft-wedding`)).status, 404)
  })
})

describe('page edge cases', () => {
  test('without PUBLIC_SITE_URL, links use the request address (and the proxy protocol when trusted)', async () => {
    const server = await startTestServer({ weddings: createFakeRepository([sampleRecord]), trustProxy: 1 })
    try {
      const plain = await (await fetch(`${server.baseUrl}/ravi-weds-sita`)).text()
      assert.equal(metaContent(plain, 'og:url'), `${server.baseUrl}/ravi-weds-sita`)

      const proxied = await (
        await fetch(`${server.baseUrl}/ravi-weds-sita`, { headers: { 'X-Forwarded-Proto': 'https' } })
      ).text()
      assert.equal(metaContent(proxied, 'og:url'), `${server.baseUrl.replace('http:', 'https:')}/ravi-weds-sita`)
    } finally {
      await server.close()
    }
  })

  test('if the database is down the app is still served, with 503 and the default tags', async () => {
    const logger = createSilentLogger()
    const server = await startTestServer({
      weddings: createFakeRepository([], { failWith: databaseUnavailableError() }),
      logger,
    })
    try {
      const response = await fetch(`${server.baseUrl}/ravi-weds-sita`)
      assert.equal(response.status, 503)
      assert.equal(response.headers.get('retry-after'), '30')
      const html = await response.text()
      assert.match(html, /<div id="app">/)
      assert.match(html, /<title>Wedding Invitation<\/title>/)
      assert.equal(logger.entries.error.length, 1)
    } finally {
      await server.close()
    }
  })

  test('a template without markers is served unchanged and the problem is logged once', async () => {
    const logger = createSilentLogger()
    const bare = '<!doctype html><html><head><title>Plain</title></head><body></body></html>'
    const server = await startTestServer({
      weddings: createFakeRepository([sampleRecord]),
      getTemplate: async () => bare,
      logger,
    })
    try {
      assert.equal(await (await fetch(`${server.baseUrl}/ravi-weds-sita`)).text(), bare)
      await fetch(`${server.baseUrl}/ravi-weds-sita`)
      assert.equal(logger.entries.warn.length, 1)
    } finally {
      await server.close()
    }
  })
})

describe('matchPage', () => {
  test('classifies paths', () => {
    assert.deepEqual(matchPage('/'), { kind: 'home' })
    assert.deepEqual(matchPage('/Sai-Weds-Lakshmi'), { kind: 'invitation', slug: 'sai-weds-lakshmi' })
    assert.deepEqual(matchPage('/sai-weds-lakshmi//'), { kind: 'invitation', slug: 'sai-weds-lakshmi' })
    assert.deepEqual(matchPage('/api'), { kind: 'unknown' })
    assert.deepEqual(matchPage('/admin'), { kind: 'admin' })
    assert.deepEqual(matchPage('/admin/weddings/1'), { kind: 'admin' })
    assert.deepEqual(matchPage('/preview/abcdefghijklmnopqrstuvwxyz'), { kind: 'preview', token: 'abcdefghijklmnopqrstuvwxyz' })
    assert.deepEqual(matchPage('/preview/abc'), { kind: 'unknown' })
    assert.deepEqual(matchPage('/preview/abcdefghijklmnopqrstuvwxyz/x'), { kind: 'unknown' })
    assert.deepEqual(matchPage('/a/b'), { kind: 'unknown' })
    assert.deepEqual(matchPage('/%3Cscript%3E'), { kind: 'unknown' })
  })
})
