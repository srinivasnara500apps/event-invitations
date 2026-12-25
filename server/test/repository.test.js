import { after, before, describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { ensureSchema } from '../db.js'
import { createWeddingRepository } from '../repositories/weddingRepository.js'
import { createStaffRepository } from '../repositories/staffRepository.js'
import { connectTestDatabase, dropTestDatabase, TEST_DATABASE_URL } from './helpers.js'

/**
 * Runs against a real Postgres when TEST_DATABASE_URL is set, e.g.
 *   TEST_DATABASE_URL=postgres://postgres@127.0.0.1:5432/postgres npm test
 * Each run uses its own throw-away schema, which is dropped afterwards.
 */
const skip = TEST_DATABASE_URL ? false : 'set TEST_DATABASE_URL to run'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

describe('wedding repository (Postgres)', { skip }, () => {
  let database
  let weddings
  let table

  const record = (overrides = {}) => ({
    slug: 'ravi-weds-sita',
    status: 'published',
    content: {
      groom: { displayName: 'Ravi' },
      bride: { displayName: 'Sita' },
      muhurtham: { datetime: '2027-02-26T10:42:00+05:30' },
      events: [{ title: 'Haldi' }, { title: 'Pelli' }],
    },
    ...overrides,
  })

  const staffMember = { id: 'staff-1', name: 'Asha' }

  before(async () => {
    database = await connectTestDatabase()
    weddings = createWeddingRepository(database)
    table = database.sql(`${database.schema}.weddings`)
  })

  after(async () => {
    await dropTestDatabase(database)
  })

  test('preparing the tables again on the next start changes nothing', async () => {
    await ensureSchema(database.sql, database.schema)
    await ensureSchema(database.sql, database.schema)
  })

  test('row level security is on for every table', async () => {
    const rows = await database.sql`
      select c.relname, c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = ${database.schema} and c.relkind = 'r' order by c.relname`
    assert.deepEqual(
      rows.map((row) => [row.relname, row.relrowsecurity]),
      [['sessions', true], ['staff', true], ['weddings', true]],
    )
  })

  test('creates a wedding and reads back only its public shape', async () => {
    assert.equal(await weddings.save(record()), 'created')
    assert.deepEqual(await weddings.findPublishedBySlug('ravi-weds-sita'), { ...record().content, slug: 'ravi-weds-sita' })
  })

  test('without overwrite an existing wedding is left untouched', async () => {
    const changed = record({ content: { ...record().content, groom: { displayName: 'Changed' } } })
    assert.equal(await weddings.save(changed), 'skipped')
    assert.equal((await weddings.findPublishedBySlug('ravi-weds-sita')).groom.displayName, 'Ravi')
  })

  test('with overwrite the content and status are replaced, creation time is kept', async () => {
    const [before] = await database.sql`select * from ${table} where slug = 'ravi-weds-sita'`
    const changed = record({ content: { ...record().content, groom: { displayName: 'Changed' } } })

    assert.equal(await weddings.save(changed, { overwrite: true }), 'updated')
    const [stored] = await database.sql`select * from ${table} where slug = 'ravi-weds-sita'`
    assert.equal(stored.content.groom.displayName, 'Changed')
    assert.deepEqual(stored.created_at, before.created_at)
    assert.ok(stored.updated_at >= before.created_at)
    assert.equal(stored.revision, before.revision + 1)
    assert.equal(stored.preview_token, before.preview_token)
  })

  test('drafts and archived weddings are not returned to guests', async () => {
    await weddings.save(record({ slug: 'draft-one', status: 'draft' }))
    await weddings.save(record({ slug: 'old-one', status: 'archived' }))
    assert.equal(await weddings.findPublishedBySlug('draft-one'), null)
    assert.equal(await weddings.findPublishedBySlug('old-one'), null)
    assert.equal(await weddings.findPublishedBySlug('missing-one'), null)
  })

  test('unpublishing hides a wedding immediately', async () => {
    await weddings.save(record({ status: 'draft' }), { overwrite: true })
    assert.equal(await weddings.findPublishedBySlug('ravi-weds-sita'), null)
  })

  test('the database itself refuses two weddings with the same slug', async () => {
    await assert.rejects(
      database.sql`insert into ${table} (slug, status, content) values ('ravi-weds-sita', 'draft', '{}')`,
      { code: '23505' },
    )
    await assert.rejects(weddings.create({ slug: 'ravi-weds-sita', content: {}, staff: staffMember }), { code: 'SLUG_TAKEN' })
  })

  test('unknown statuses are refused', async () => {
    await assert.rejects(weddings.save(record({ status: 'live' })), /Unknown wedding status/)
    await assert.rejects(database.sql`insert into ${table} (slug, status, content) values ('x-y', 'live', '{}')`, { code: '23514' })
  })

  test('new weddings get a UUID, a preview link and revision 1', async () => {
    const created = await weddings.create({ slug: 'new-one', content: record().content, client: { name: 'Kiran' }, staff: staffMember })
    assert.match(created.id, UUID)
    assert.equal(created.revision, 1)
    assert.equal(created.status, 'draft')
    assert.match(created.previewToken, /^[A-Za-z0-9_-]{32}$/)
    assert.deepEqual(created.createdBy, { name: 'Asha' })
    assert.deepEqual(created.content.events, record().content.events, 'lists inside the content survive')
    assert.ok(created.createdAt instanceof Date)
    assert.deepEqual(await weddings.findById(created.id), created)
  })

  test('weddings imported from MongoDB keep their old id', async () => {
    const id = '65a1b2c3d4e5f60718293a4b'
    await database.sql`insert into ${table} (id, slug, status, content, revision) values (${id}, 'imported-one', 'draft', ${{ groom: { displayName: 'Old' } }}, 4)`
    const found = await weddings.findById(id)
    assert.equal(found.id, id)
    assert.equal(found.revision, 4)
    assert.equal(found.content.groom.displayName, 'Old')
  })

  test('updates need the current revision, and links lock once published', async () => {
    const created = await weddings.create({ slug: 'lock-test', content: record().content, staff: staffMember })
    const saved = await weddings.update(created.id, {
      revision: 1,
      slug: 'lock-test-2',
      content: record().content,
      client: { name: 'Uma' },
      notes: 'call after 6',
      staff: { id: 'staff-2', name: 'Eshwar' },
    })
    assert.equal(saved.revision, 2)
    assert.equal(saved.slug, 'lock-test-2')
    assert.deepEqual(saved.updatedBy, { name: 'Eshwar' })
    assert.equal(saved.notes, 'call after 6')

    await assert.rejects(
      weddings.update(created.id, { revision: 1, slug: 'lock-test-2', content: record().content, staff: staffMember }),
      { code: 'REVISION_CONFLICT' },
    )

    const published = await weddings.setStatus(created.id, { status: 'published', revision: 2, staff: staffMember })
    assert.equal(published.revision, 3)
    assert.ok(published.publishedAt instanceof Date)
    await assert.rejects(
      weddings.update(created.id, { revision: 3, slug: 'lock-test-3', content: record().content, staff: staffMember }),
      { code: 'SLUG_LOCKED' },
    )
    await assert.rejects(weddings.setStatus(created.id, { status: 'draft', revision: 1, staff: staffMember }), { code: 'REVISION_CONFLICT' })

    const renewed = await weddings.renewPreviewToken(created.id, { revision: 3, staff: staffMember })
    assert.notEqual(renewed.previewToken, published.previewToken)
    assert.equal(await weddings.findPreview(published.previewToken), null)
    assert.equal((await weddings.findPreview(renewed.previewToken)).wedding.slug, 'lock-test-2')

    await assert.rejects(weddings.findById('00000000-0000-4000-8000-000000000000'), { code: 'NOT_FOUND' })
    await assert.rejects(
      weddings.setStatus('00000000-0000-4000-8000-000000000000', { status: 'draft', revision: 1, staff: staffMember }),
      { code: 'NOT_FOUND' },
    )
  })

  test('renaming to a link another wedding uses is refused', async () => {
    const created = await weddings.create({ slug: 'rename-me', content: record().content, staff: staffMember })
    await assert.rejects(
      weddings.update(created.id, { revision: 1, slug: 'new-one', content: record().content, staff: staffMember }),
      { code: 'SLUG_TAKEN' },
    )
  })

  test('the list filters by status and searches names, links and clients', async () => {
    await weddings.create({ slug: 'percent-test', content: { groom: { displayName: '100% Raju' }, bride: { displayName: 'Rani' } }, staff: staffMember })
    await weddings.create({ slug: 'telugu-test', content: { groom: { displayName: 'రవి' }, bride: { displayName: 'సీత' } }, staff: staffMember })
    await weddings.create({
      slug: 'birthday-test',
      content: { eventType: 'birthday', host: { displayName: 'Aarav', title: '1st Birthday' } },
      staff: staffMember,
    })

    const active = await weddings.list()
    assert.ok(active.every((w) => ['draft', 'review', 'published'].includes(w.status)))
    assert.ok(!active.some((w) => w.slug === 'old-one'))
    assert.deepEqual((await weddings.list({ status: 'archived' })).map((w) => w.slug), ['old-one'])
    assert.ok((await weddings.list({ status: 'all' })).some((w) => w.slug === 'old-one'))

    const sorted = active.map((w) => w.updatedAt.getTime())
    assert.deepEqual(sorted, [...sorted].sort((a, b) => b - a), 'newest first')

    assert.deepEqual((await weddings.list({ query: 'KIRAN' })).map((w) => w.slug), ['new-one'])
    assert.deepEqual((await weddings.list({ query: '100%' })).map((w) => w.slug), ['percent-test'])
    assert.deepEqual((await weddings.list({ query: '%' })).map((w) => w.slug), ['percent-test'], '% is matched literally')
    assert.deepEqual((await weddings.list({ query: 'lock_test' })).map((w) => w.slug), [], '_ is matched literally')
    assert.deepEqual((await weddings.list({ query: 'సీత' })).map((w) => w.slug), ['telugu-test'])
    assert.deepEqual((await weddings.list({ query: 'aarav' })).map((w) => w.slug), ['birthday-test'], 'host names are searched')
    assert.deepEqual((await weddings.list({ query: '1st birth' })).map((w) => w.slug), ['birthday-test'], 'occasions are searched')
    const [birthday] = await weddings.list({ query: 'birthday-test' })
    assert.equal(birthday.eventType, 'birthday')
    assert.equal(birthday.hostName, 'Aarav')
    assert.equal(birthday.eventTitle, '1st Birthday')

    const [summary] = await weddings.list({ query: 'new-one' })
    assert.deepEqual(Object.keys(summary).sort(), [
      'brideName',
      'clientName',
      'eventTitle',
      'eventType',
      'groomName',
      'hostName',
      'id',
      'muhurtham',
      'slug',
      'status',
      'timeZone',
      'updatedAt',
      'updatedBy',
    ])
    assert.equal(summary.eventType, 'wedding', 'records without a type are weddings')
    assert.equal(summary.groomName, 'Ravi')
    assert.equal(summary.muhurtham, '2027-02-26T10:42:00+05:30')
    assert.equal(summary.clientName, 'Kiran')
  })

  test('unique links, duplicates and deleting', async () => {
    assert.equal(await weddings.isSlugAvailable('new-one'), false)
    assert.equal(await weddings.isSlugAvailable('free-one'), true)
    assert.equal(await weddings.uniqueSlug('new-one'), 'new-one-2')

    const [source] = await weddings.list({ query: 'new-one' })
    const copy = await weddings.duplicate(source.id, { staff: staffMember })
    assert.equal(copy.slug, 'new-one-copy')
    assert.deepEqual(copy.client, {}, 'client details are not copied')
    assert.equal((await weddings.listContents()).length >= 2, true)

    await weddings.remove(copy.id)
    await assert.rejects(weddings.remove(copy.id), { code: 'NOT_FOUND' })
  })
})

describe('staff repository (Postgres)', { skip }, () => {
  let database
  let staff

  before(async () => {
    database = await connectTestDatabase()
    staff = createStaffRepository(database)
  })

  after(async () => {
    await dropTestDatabase(database)
  })

  test('accounts, sessions and signing out', async () => {
    const member = await staff.create({ email: ' Asha@Example.com ', name: ' Asha ', role: 'admin', passwordHash: 'hash-1' })
    assert.match(member.id, UUID)
    assert.equal(member.email, 'asha@example.com')
    assert.equal(member.name, 'Asha')
    assert.equal('passwordHash' in member, false)
    assert.equal((await staff.findByEmail('ASHA@example.com')).passwordHash, 'hash-1')
    await assert.rejects(staff.create({ email: 'asha@example.com', name: 'Again', role: 'admin', passwordHash: 'x' }), { code: '23505' })
    await assert.rejects(staff.create({ email: 'x@example.com', name: 'X', role: 'owner', passwordHash: 'x' }), /Role must be/)

    const token = await staff.createSession(member.id, { userAgent: 'x'.repeat(500) })
    const session = await staff.findSession(token)
    assert.equal(session.staff.email, 'asha@example.com')
    assert.equal(session.refreshed, false)
    assert.equal('passwordHash' in session.staff, false)
    assert.equal(await staff.findSession(`${token}x`), null)
    assert.equal(await staff.findSession('short'), null)

    const [row] = await database.sql`select * from ${database.sql(`${database.schema}.sessions`)}`
    assert.notEqual(row.id, token, 'only a hash of the token is stored')
    assert.equal(row.user_agent.length, 300)

    await staff.recordLogin(member.id)
    const [listed] = await staff.list()
    assert.ok(listed.lastLoginAt instanceof Date)
    assert.equal('passwordHash' in listed, false)

    await staff.setPassword(member.id, 'hash-2')
    assert.equal(await staff.findSession(token), null, 'a new password signs out everywhere')

    const again = await staff.createSession(member.id)
    await staff.setActive(member.id, false)
    assert.equal(await staff.findSession(again), null)
    await staff.setActive(member.id, true)

    const third = await staff.createSession(member.id)
    await staff.deleteSession(third)
    assert.equal(await staff.findSession(third), null)
  })

  test('old sessions are refreshed, expired ones refused and cleared away', async () => {
    const sessions = database.sql(`${database.schema}.sessions`)
    const member = await staff.create({ email: 'eshwar@example.com', name: 'Eshwar', role: 'editor', passwordHash: 'h' })
    const token = await staff.createSession(member.id)
    await database.sql`update ${sessions} set last_seen_at = now() - interval '2 hours'`
    assert.equal((await staff.findSession(token)).refreshed, true)
    assert.equal((await staff.findSession(token)).refreshed, false)

    await database.sql`update ${sessions} set expires_at = now() - interval '1 second'`
    assert.equal(await staff.findSession(token), null)
    await staff.createSession(member.id)
    const [{ count }] = await database.sql`select count(*)::int as count from ${sessions}`
    assert.equal(count, 1, 'the expired session was deleted')
  })
})
