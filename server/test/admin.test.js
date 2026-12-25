import { after, before, describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createApp } from '../app.js'
import { hashPassword } from '../lib/password.js'
import { createWeddingRepository } from '../repositories/weddingRepository.js'
import { createStaffRepository } from '../repositories/staffRepository.js'
import { createCloudinary } from '../lib/cloudinary.js'
import { connectTestDatabase, createSilentLogger, dropTestDatabase, fakeCloudinaryApi, TEMPLATE, TEST_DATABASE_URL } from './helpers.js'

/**
 * The admin API end to end, against a real Postgres (a throw-away schema, dropped afterwards):
 *   TEST_DATABASE_URL=postgres://postgres@127.0.0.1:5432/postgres npm test
 */

const ADMIN = { email: 'admin@example.com', name: 'Asha Admin', password: 'admin-password-123' }
const EDITOR = { email: 'editor@example.com', name: 'Eshwar Editor', password: 'editor-password-123' }

/** A tiny browser stand-in: keeps the session cookie and sends the page's Origin on changes. */
function createClient(baseUrl) {
  let cookie = ''
  async function request(method, path, body, { origin = baseUrl } = {}) {
    const headers = {}
    if (cookie) headers.cookie = cookie
    if (body !== undefined) headers['content-type'] = 'application/json'
    if (method !== 'GET' && origin) headers.origin = origin
    const response = await fetch(`${baseUrl}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
    for (const setCookie of response.headers.getSetCookie()) {
      const [pair] = setCookie.split(';')
      const [name, value] = pair.split('=')
      if (name === 'wi_admin') cookie = value ? `wi_admin=${value}` : ''
    }
    const text = await response.text()
    return { status: response.status, headers: response.headers, body: text ? JSON.parse(text) : null }
  }
  return {
    get: (path, options) => request('GET', path, undefined, options),
    post: (path, body, options) => request('POST', path, body ?? {}, options),
    put: (path, body, options) => request('PUT', path, body, options),
    del: (path, options) => request('DELETE', path, undefined, options),
    login: (who) => request('POST', '/api/admin/session', { email: who.email, password: who.password }),
    get cookie() {
      return cookie
    },
  }
}

describe('admin API (Postgres)', { skip: TEST_DATABASE_URL ? false : 'set TEST_DATABASE_URL to run' }, () => {
  let connection
  let server
  let baseUrl
  let staff

  before(async () => {
    connection = await connectTestDatabase()
    staff = createStaffRepository(connection)
    await staff.create({ email: ADMIN.email, name: ADMIN.name, role: 'admin', passwordHash: await hashPassword(ADMIN.password) })
    await staff.create({ email: EDITOR.email, name: EDITOR.name, role: 'editor', passwordHash: await hashPassword(EDITOR.password) })

    const app = createApp({
      weddings: createWeddingRepository(connection),
      staff,
      checkHealth: async () => {},
      getTemplate: async () => TEMPLATE,
      logger: createSilentLogger(),
    })
    server = app.listen(0, '127.0.0.1')
    await once(server, 'listening')
    baseUrl = `http://127.0.0.1:${server.address().port}`
  })

  after(async () => {
    await new Promise((resolve) => server?.close(resolve))
    await dropTestDatabase(connection)
  })

  describe('signing in', () => {
    test('everything except sign-in needs a session', async () => {
      const client = createClient(baseUrl)
      for (const path of ['/api/admin/session', '/api/admin/weddings', '/api/admin/weddings/000000000000000000000000']) {
        const response = await client.get(path)
        assert.equal(response.status, 401, path)
        assert.equal(response.body.error.code, 'UNAUTHENTICATED')
        assert.equal(response.headers.get('cache-control'), 'no-store')
      }
    })

    test('wrong password and unknown email get the same answer', async () => {
      const client = createClient(baseUrl)
      const wrong = await client.login({ email: ADMIN.email, password: 'not-the-password' })
      const unknown = await client.login({ email: 'nobody@example.com', password: 'not-the-password' })
      assert.equal(wrong.status, 401)
      assert.deepEqual(wrong.body, unknown.body)
      assert.equal(client.cookie, '')
    })

    test('missing fields and injection attempts are rejected as validation errors', async () => {
      const client = createClient(baseUrl)
      const empty = await client.post('/api/admin/session', {})
      assert.equal(empty.status, 422)
      assert.deepEqual(empty.body.error.fields.map((f) => f.path), ['email', 'password'])
      const injected = await client.post('/api/admin/session', { email: { $ne: null }, password: { $ne: null } })
      assert.equal(injected.status, 422)
    })

    test('changes from other sites are refused', async () => {
      const client = createClient(baseUrl)
      assert.equal((await client.post('/api/admin/session', ADMIN, { origin: 'https://evil.example' })).status, 403)
      assert.equal((await client.post('/api/admin/session', ADMIN, { origin: null })).status, 403)
    })

    test('a correct sign-in sets a locked-down session cookie and returns the profile only', async () => {
      const client = createClient(baseUrl)
      const response = await client.login(ADMIN)
      assert.equal(response.status, 200)
      assert.deepEqual(Object.keys(response.body.staff).sort(), ['email', 'id', 'name', 'role'])
      const cookie = response.headers.getSetCookie().find((c) => c.startsWith('wi_admin='))
      assert.match(cookie, /HttpOnly/)
      assert.match(cookie, /SameSite=Strict/)
      assert.match(cookie, /Path=\/api\/admin/)
      assert.equal(response.body.siteUrl, baseUrl, 'links are built on the address the panel is used from')
      assert.equal(response.body.uploads, false, 'uploads are off without Cloudinary settings')
      assert.equal((await client.get('/api/admin/session')).body.staff.email, ADMIN.email)
    })

    test('signing out ends the session', async () => {
      const client = createClient(baseUrl)
      await client.login(EDITOR)
      const stolenCookie = client.cookie
      assert.equal((await client.del('/api/admin/session')).status, 204)
      assert.equal((await client.get('/api/admin/session')).status, 401)
      const replay = await fetch(`${baseUrl}/api/admin/session`, { headers: { cookie: stolenCookie } })
      assert.equal(replay.status, 401, 'the old cookie is useless after sign-out')
    })

    test('disabling an account signs it out immediately', async () => {
      const temp = { email: 'temp@example.com', name: 'Temp', password: 'temporary-password-1' }
      const member = await staff.create({ email: temp.email, name: temp.name, role: 'editor', passwordHash: await hashPassword(temp.password) })
      const client = createClient(baseUrl)
      assert.equal((await client.login(temp)).status, 200)
      await staff.setActive(member.id, false)
      assert.equal((await client.get('/api/admin/weddings')).status, 401)
      assert.equal((await client.login(temp)).status, 401)
    })

    test('repeated wrong passwords lock the account for a while, even for the right password', async () => {
      const target = { email: 'locked@example.com', name: 'Locked', password: 'the-right-password-1' }
      await staff.create({ email: target.email, name: target.name, role: 'editor', passwordHash: await hashPassword(target.password) })
      const client = createClient(baseUrl)
      for (let i = 0; i < 8; i += 1) await client.login({ email: target.email, password: `wrong-${i}-password` })
      const blocked = await client.login(target)
      assert.equal(blocked.status, 429)
      assert.ok(Number(blocked.headers.get('retry-after')) > 0)
    })
  })

  describe('weddings', () => {
    let admin
    let editor
    let wedding

    before(async () => {
      admin = createClient(baseUrl)
      editor = createClient(baseUrl)
      assert.equal((await admin.login(ADMIN)).status, 200)
      assert.equal((await editor.login(EDITOR)).status, 200)
    })

    test('creating a wedding builds its link from the names and starts as a draft', async () => {
      const response = await editor.post('/api/admin/weddings', { groomName: 'Ravi', brideName: 'Sita', datetime: '2027-03-01T09:00:00+05:30' })
      assert.equal(response.status, 201)
      wedding = response.body.wedding
      assert.equal(wedding.slug, 'ravi-weds-sita')
      assert.equal(wedding.status, 'draft')
      assert.equal(wedding.revision, 1)
      assert.match(wedding.previewToken, /^[A-Za-z0-9_-]{32}$/)
      assert.equal(wedding.content.groom.displayName, 'Ravi')
      assert.equal(wedding.content.slokam.title, 'Ganesha Prarthana')
      assert.equal(wedding.createdBy.name, EDITOR.name)

      const again = await editor.post('/api/admin/weddings', { groomName: 'Ravi', brideName: 'Sita', datetime: '2027-03-01T09:00:00+05:30' })
      assert.equal(again.body.wedding.slug, 'ravi-weds-sita-2')
    })

    test('creating checks the fields and the chosen link', async () => {
      const missing = await editor.post('/api/admin/weddings', {})
      assert.equal(missing.status, 422)
      assert.deepEqual(missing.body.error.fields.map((f) => f.path).sort(), ['brideName', 'datetime', 'groomName'])

      const base = { groomName: 'A', brideName: 'B', datetime: '2027-03-01T09:00:00+05:30' }
      assert.equal((await editor.post('/api/admin/weddings', { ...base, slug: 'Not A Slug' })).status, 422)
      assert.equal((await editor.post('/api/admin/weddings', { ...base, slug: 'admin' })).status, 422)
      const taken = await editor.post('/api/admin/weddings', { ...base, slug: 'ravi-weds-sita' })
      assert.equal(taken.status, 409)
      assert.equal(taken.body.error.code, 'SLUG_TAKEN')
      assert.equal((await editor.post('/api/admin/weddings', { ...base, timeZone: 'Mars/Base' })).status, 422)
    })

    test('other event types are created from the host and occasion names', async () => {
      const datetime = '2027-04-10T18:00:00+05:30'
      const birthday = await editor.post('/api/admin/weddings', { eventType: 'birthday', hostName: 'Aarav', eventTitle: '1st Birthday', datetime })
      assert.equal(birthday.status, 201)
      const record = birthday.body.wedding
      assert.equal(record.slug, 'aarav-1st-birthday')
      assert.equal(record.content.eventType, 'birthday')
      assert.deepEqual(record.content.host, { title: '1st Birthday', displayName: 'Aarav' })
      assert.equal(record.content.groom, undefined)
      assert.equal(record.content.blessings, undefined, 'birthdays start without the Ganesha blessing')
      assert.equal(record.content.invitation.title, 'Birthday Invitation')

      const home = await editor.post('/api/admin/weddings', { eventType: 'housewarming', hostName: 'Ravi & Sita', datetime })
      assert.equal(home.body.wedding.slug, 'ravi-sita-gruhapravesam')
      assert.equal(home.body.wedding.content.host.title, 'Gruhapravesam', 'the occasion has a default')

      const missing = await editor.post('/api/admin/weddings', { eventType: 'temple', datetime })
      assert.equal(missing.status, 422)
      assert.deepEqual(missing.body.error.fields.map((f) => f.path).sort(), ['eventTitle', 'hostName'], 'temple events need both names')
      assert.equal((await editor.post('/api/admin/weddings', { eventType: 'party', hostName: 'A', datetime })).status, 422)

      const summary = (await editor.get('/api/admin/weddings?q=aarav')).body.weddings[0]
      assert.equal(summary.eventType, 'birthday')
      assert.equal(summary.hostName, 'Aarav')
      assert.equal(summary.eventTitle, '1st Birthday')
    })

    test('the event type can be changed later; the right names are then required', async () => {
      const created = (await editor.post('/api/admin/weddings', { groomName: 'Type', brideName: 'Change', datetime: '2027-05-01T09:00:00+05:30' })).body.wedding
      const save = (content, revision) => editor.put(`/api/admin/weddings/${created.id}`, { revision, slug: created.slug, content })

      const refused = await save({ ...created.content, eventType: 'special' }, created.revision)
      assert.equal(refused.status, 422)
      assert.deepEqual(refused.body.error.fields.map((f) => f.path), ['host.displayName'])

      const saved = await save({ ...created.content, eventType: 'special', host: { displayName: 'Rama Rao', title: 'Shashtipoorthi' } }, created.revision)
      assert.equal(saved.status, 200)
      assert.equal(saved.body.wedding.content.eventType, 'special')
      assert.equal(saved.body.wedding.content.groom.displayName, 'Type', 'the couple is kept in case the type is changed back')
    })

    test('link availability check', async () => {
      assert.deepEqual((await editor.get('/api/admin/slugs/ravi-weds-sita')).body, { slug: 'ravi-weds-sita', valid: true, available: false })
      assert.deepEqual((await editor.get('/api/admin/slugs/new-couple')).body, { slug: 'new-couple', valid: true, available: true })
      assert.equal((await editor.get('/api/admin/slugs/preview')).body.valid, false)
    })

    test('the list shows summaries and supports search and status filters', async () => {
      const all = (await editor.get('/api/admin/weddings')).body.weddings
      const summary = all.find((w) => w.id === wedding.id)
      assert.ok(summary)
      assert.equal('content' in summary, false)
      assert.equal(summary.timeZone, 'Asia/Kolkata', 'dates in the list are shown in the venue time zone')
      assert.equal(summary.muhurtham, '2027-03-01T09:00:00+05:30')
      const found = (await editor.get('/api/admin/weddings?q=sit')).body.weddings
      assert.ok(found.every((w) => /sita/i.test(w.brideName) || /sit/i.test(w.slug)))
      assert.equal((await editor.get('/api/admin/weddings?status=published')).body.weddings.length, 0)
      assert.equal((await editor.get('/api/admin/weddings?q=(((')).status, 200, 'search text is not treated as a pattern')
    })

    test('saving cleans the content, stores private details and moves the revision on', async () => {
      const response = await editor.put(`/api/admin/weddings/${wedding.id}`, {
        revision: wedding.revision,
        slug: wedding.slug,
        content: { ...wedding.content, venue: { name: 'Kalyana Mandapam', $set: 'x' }, unknownSection: { a: 1 } },
        client: { name: 'Anil Kumar', phone: '+91 90000 11111' },
        notes: 'Bride prefers maroon',
      })
      assert.equal(response.status, 200)
      wedding = response.body.wedding
      assert.equal(wedding.revision, 2)
      assert.deepEqual(wedding.content.venue, { name: 'Kalyana Mandapam' })
      assert.equal('unknownSection' in wedding.content, false)
      assert.deepEqual(wedding.client, { name: 'Anil Kumar', phone: '919000011111' })
      assert.equal(wedding.updatedBy.name, EDITOR.name)
    })

    test('a stale save is refused instead of overwriting a colleague', async () => {
      const response = await admin.put(`/api/admin/weddings/${wedding.id}`, { revision: 1, slug: wedding.slug, content: wedding.content })
      assert.equal(response.status, 409)
      assert.equal(response.body.error.code, 'REVISION_CONFLICT')
    })

    test('invalid content is reported field by field and nothing is saved', async () => {
      const response = await editor.put(`/api/admin/weddings/${wedding.id}`, {
        revision: wedding.revision,
        slug: 'Bad Slug',
        content: { ...wedding.content, groom: { displayName: '' }, rsvp: { contacts: [{ label: 'Bride', whatsapp: 'x' }] } },
      })
      assert.equal(response.status, 422)
      assert.deepEqual(response.body.error.fields.map((f) => f.path), ['slug', 'groom.displayName', 'rsvp.contacts.0.whatsapp'])
      assert.equal((await editor.get(`/api/admin/weddings/${wedding.id}`)).body.wedding.revision, wedding.revision)
    })

    test('the client preview works for drafts while the public link stays hidden', async () => {
      const preview = await fetch(`${baseUrl}/api/preview/${wedding.previewToken}`)
      assert.equal(preview.status, 200)
      const body = await preview.json()
      assert.equal(body.status, 'draft')
      assert.equal(body.wedding.venue.name, 'Kalyana Mandapam')
      assert.equal(JSON.stringify(body).includes('Anil'), false, 'client details never reach the preview')
      assert.equal((await fetch(`${baseUrl}/api/weddings/${wedding.slug}`)).status, 404)
    })

    test('review → published makes it public; the link is then locked', async () => {
      let response = await editor.post(`/api/admin/weddings/${wedding.id}/status`, { status: 'review', revision: wedding.revision })
      assert.equal(response.body.wedding.status, 'review')
      response = await editor.post(`/api/admin/weddings/${wedding.id}/status`, { status: 'published', revision: response.body.wedding.revision })
      wedding = response.body.wedding
      assert.equal(wedding.status, 'published')
      assert.ok(wedding.publishedAt)

      const publicResponse = await fetch(`${baseUrl}/api/weddings/${wedding.slug}`)
      assert.equal(publicResponse.status, 200)
      const text = await publicResponse.text()
      for (const secret of ['Anil', 'maroon', wedding.previewToken, 'revision']) assert.equal(text.includes(secret), false, secret)

      const rename = await editor.put(`/api/admin/weddings/${wedding.id}`, { revision: wedding.revision, slug: 'renamed-link', content: wedding.content })
      assert.equal(rename.status, 409)
      assert.equal(rename.body.error.code, 'SLUG_LOCKED')
      assert.equal((await editor.post(`/api/admin/weddings/${wedding.id}/status`, { status: 'live', revision: wedding.revision })).status, 422)
    })

    test('a new preview link replaces the old one', async () => {
      const oldToken = wedding.previewToken
      const response = await editor.post(`/api/admin/weddings/${wedding.id}/preview-link`, { revision: wedding.revision })
      wedding = response.body.wedding
      assert.notEqual(wedding.previewToken, oldToken)
      assert.equal((await fetch(`${baseUrl}/api/preview/${oldToken}`)).status, 404)
      assert.equal((await fetch(`${baseUrl}/api/preview/${wedding.previewToken}`)).status, 200)
    })

    test('duplicating starts a new draft without the client details', async () => {
      const response = await editor.post(`/api/admin/weddings/${wedding.id}/duplicate`)
      assert.equal(response.status, 201)
      const copy = response.body.wedding
      assert.equal(copy.slug, 'ravi-weds-sita-copy')
      assert.equal(copy.status, 'draft')
      assert.deepEqual(copy.client, {})
      assert.equal(copy.content.venue.name, 'Kalyana Mandapam')
      assert.notEqual(copy.previewToken, wedding.previewToken)
    })

    test('only admins can delete', async () => {
      assert.equal((await editor.del(`/api/admin/weddings/${wedding.id}`)).status, 403)
      const deleted = await admin.del(`/api/admin/weddings/${wedding.id}`)
      assert.equal(deleted.status, 200)
      assert.deepEqual(deleted.body, { deleted: true, media: null }, 'no Cloudinary clean-up when uploads are off')
      assert.equal((await admin.get(`/api/admin/weddings/${wedding.id}`)).status, 404)
      assert.equal((await fetch(`${baseUrl}/api/weddings/${wedding.slug}`)).status, 404)
    })

    test('malformed ids and unknown endpoints answer 404', async () => {
      assert.equal((await admin.get('/api/admin/weddings/not-an-id')).status, 404)
      assert.equal((await admin.get('/api/admin/nothing-here')).status, 404)
    })

    test('upload permission is refused while uploads are off', async () => {
      const created = await admin.post('/api/admin/weddings', { groomName: 'Off', brideName: 'Line', datetime: '2027-05-01T09:00:00+05:30' })
      const response = await admin.post(`/api/admin/weddings/${created.body.wedding.id}/uploads`, { kind: 'image' })
      assert.equal(response.status, 503)
      assert.equal(response.body.error.code, 'UPLOADS_DISABLED')
    })
  })

  describe('uploads (simulated Cloudinary)', () => {
    const SECRET = 'not-a-real-secret-for-tests'
    let api
    let uploadServer
    let uploadUrl
    let admin
    let editor

    before(async () => {
      api = fakeCloudinaryApi()
      const cloudinary = createCloudinary(
        { cloudName: 'democloud', apiKey: '123456789012345', apiSecret: SECRET, folder: 'wedding-invitations' },
        { fetch: api.fetch },
      )
      const app = createApp({
        weddings: createWeddingRepository(connection),
        staff,
        cloudinary,
        checkHealth: async () => {},
        getTemplate: async () => TEMPLATE,
        logger: createSilentLogger(),
      })
      uploadServer = app.listen(0, '127.0.0.1')
      await once(uploadServer, 'listening')
      uploadUrl = `http://127.0.0.1:${uploadServer.address().port}`
      admin = createClient(uploadUrl)
      editor = createClient(uploadUrl)
      assert.equal((await admin.login(ADMIN)).status, 200)
      assert.equal((await editor.login(EDITOR)).status, 200)
    })

    after(async () => {
      await new Promise((resolve) => uploadServer?.close(resolve))
    })

    const file = (weddingId, name, type = 'image') =>
      `https://res.cloudinary.com/democloud/${type}/upload/v1/wedding-invitations/${weddingId}/${name}.${type === 'image' ? 'jpg' : 'mp3'}`

    test('the session says uploads are on', async () => {
      assert.equal((await editor.get('/api/admin/session')).body.uploads, true)
    })

    test('staff get a signed permission for their wedding only, without the secret', async () => {
      const created = await editor.post('/api/admin/weddings', { groomName: 'Up', brideName: 'Load', datetime: '2027-06-01T09:00:00+05:30' })
      const id = created.body.wedding.id
      const response = await editor.post(`/api/admin/weddings/${id}/uploads`, { kind: 'image' })
      assert.equal(response.status, 200)
      const { upload } = response.body
      assert.equal(upload.url, 'https://api.cloudinary.com/v1_1/democloud/image/upload')
      assert.equal(upload.fields.asset_folder, `wedding-invitations/${id}`)
      assert.equal(upload.fields.public_id_prefix, `wedding-invitations/${id}`)
      assert.match(upload.fields.signature, /^[a-f0-9]{40}$/)
      assert.ok(!JSON.stringify(response.body).includes(SECRET))
      assert.equal((await editor.post(`/api/admin/weddings/${id}/uploads`, { kind: 'audio' })).body.upload.url.endsWith('/video/upload'), true)
      const video = (await editor.post(`/api/admin/weddings/${id}/uploads`, { kind: 'video' })).body.upload
      assert.equal(video.url.endsWith('/video/upload'), true)
      assert.equal(video.fields.allowed_formats, 'mp4,mov,m4v,webm')

      assert.equal((await editor.post(`/api/admin/weddings/${id}/uploads`, { kind: 'pdf' })).status, 422)
      assert.equal((await editor.post(`/api/admin/weddings/${id}/uploads`, {})).status, 422)
      assert.equal((await editor.post('/api/admin/weddings/0123456789abcdef01234567/uploads', { kind: 'image' })).status, 404)
      assert.equal((await createClient(uploadUrl).post(`/api/admin/weddings/${id}/uploads`, { kind: 'image' })).status, 401)
      assert.equal(
        (await editor.post(`/api/admin/weddings/${id}/uploads`, { kind: 'image' }, { origin: 'https://evil.example' })).status,
        403,
      )
    })

    test('if Cloudinary cannot be reached to prepare an upload, staff are told to try again', async () => {
      const offline = createCloudinary(
        { cloudName: 'democloud', apiKey: '123456789012345', apiSecret: SECRET, folder: 'wedding-invitations' },
        {
          fetch: async () => {
            throw new TypeError('fetch failed')
          },
        },
      )
      const app = createApp({
        weddings: createWeddingRepository(connection),
        staff,
        cloudinary: offline,
        checkHealth: async () => {},
        getTemplate: async () => TEMPLATE,
        logger: createSilentLogger(),
      })
      const offlineServer = app.listen(0, '127.0.0.1')
      await once(offlineServer, 'listening')
      try {
        const offlineUrl = `http://127.0.0.1:${offlineServer.address().port}`
        const client = createClient(offlineUrl)
        await client.login(EDITOR)
        const created = await client.post('/api/admin/weddings', { groomName: 'No', brideName: 'Net', datetime: '2027-08-01T09:00:00+05:30' })
        const response = await client.post(`/api/admin/weddings/${created.body.wedding.id}/uploads`, { kind: 'image' })
        assert.equal(response.status, 503)
        assert.equal(response.body.error.code, 'UPLOADS_UNAVAILABLE')
        assert.ok(!JSON.stringify(response.body).includes(SECRET))
      } finally {
        await new Promise((resolve) => offlineServer.close(resolve))
      }
    })

    test("deleting a wedding removes its files but keeps those its copy still shows", async () => {
      const created = await admin.post('/api/admin/weddings', { groomName: 'Del', brideName: 'Ete', datetime: '2027-07-01T09:00:00+05:30' })
      let wedding = created.body.wedding
      const id = wedding.id
      const store = (resourceType, name) => {
        const publicId = `wedding-invitations/${id}/${name}`
        api.stored.set(`${resourceType}:${publicId}`, { resourceType, publicId })
      }
      // "never-saved" was uploaded but the wedding was never saved with it: only the folder listing finds it.
      for (const name of ['kept', 'gone', 'never-saved']) store('image', name)
      store('video', 'song')

      const content = {
        ...wedding.content,
        gallery: [{ src: file(id, 'kept') }, { src: file(id, 'gone') }],
        music: { src: file(id, 'song', 'video') },
      }
      wedding = (await admin.put(`/api/admin/weddings/${id}`, { ...wedding, content })).body.wedding
      const copy = (await admin.post(`/api/admin/weddings/${id}/duplicate`)).body.wedding
      const copyContent = { ...copy.content, gallery: [{ src: file(id, 'kept') }], music: undefined }
      assert.equal((await admin.put(`/api/admin/weddings/${copy.id}`, { ...copy, content: copyContent })).status, 200)

      const response = await admin.del(`/api/admin/weddings/${id}`)
      assert.equal(response.status, 200)
      assert.deepEqual(response.body, { deleted: true, media: { removed: 3, kept: 1, failed: 0 } })
      assert.deepEqual(
        [...api.stored.keys()].filter((key) => key.includes(id)),
        [`image:wedding-invitations/${id}/kept`],
      )
      assert.equal((await admin.get(`/api/admin/weddings/${copy.id}`)).body.wedding.content.gallery[0].src, file(id, 'kept'))
    })
  })
})
