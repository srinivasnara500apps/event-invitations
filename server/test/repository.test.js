import { after, before, describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { connectToDatabase, COLLECTIONS } from '../db.js'
import { createWeddingRepository } from '../repositories/weddingRepository.js'

/**
 * Runs against a real MongoDB when TEST_MONGODB_URI is set, e.g.
 *   TEST_MONGODB_URI=mongodb://127.0.0.1:27017 npm test
 * Each run uses its own throw-away database, which is dropped afterwards.
 */
const uri = process.env.TEST_MONGODB_URI

describe('wedding repository (MongoDB)', { skip: uri ? false : 'set TEST_MONGODB_URI to run' }, () => {
  let connection
  let weddings

  const record = (overrides = {}) => ({
    slug: 'ravi-weds-sita',
    status: 'published',
    content: {
      groom: { displayName: 'Ravi' },
      bride: { displayName: 'Sita' },
      muhurtham: { datetime: '2027-02-26T10:42:00+05:30' },
    },
    ...overrides,
  })

  before(async () => {
    connection = await connectToDatabase({
      mongoUri: uri,
      mongoDbName: `andhra_wedding_test_${randomBytes(4).toString('hex')}`,
    })
    weddings = createWeddingRepository(connection.db)
  })

  after(async () => {
    await connection?.db.dropDatabase()
    await connection?.client.close()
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
    const collection = connection.db.collection(COLLECTIONS.weddings)
    const { createdAt } = await collection.findOne({ slug: 'ravi-weds-sita' })
    const changed = record({ content: { ...record().content, groom: { displayName: 'Changed' } } })

    assert.equal(await weddings.save(changed, { overwrite: true }), 'updated')
    const stored = await collection.findOne({ slug: 'ravi-weds-sita' })
    assert.equal(stored.content.groom.displayName, 'Changed')
    assert.deepEqual(stored.createdAt, createdAt)
    assert.ok(stored.updatedAt >= createdAt)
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
    const collection = connection.db.collection(COLLECTIONS.weddings)
    await assert.rejects(collection.insertOne({ slug: 'ravi-weds-sita', status: 'draft', content: {} }), { code: 11000 })
  })

  test('unknown statuses are refused', async () => {
    await assert.rejects(weddings.save(record({ status: 'live' })), /Unknown wedding status/)
  })
})
