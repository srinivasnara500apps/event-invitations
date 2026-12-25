import { randomBytes } from 'node:crypto'
import { COLLECTIONS } from '../db.js'
import { AppError, notFound } from '../lib/errors.js'
import { SLUG_MAX_LENGTH } from '../lib/slug.js'
import { toPublicWedding, WEDDING_STATUSES } from '../lib/weddingContent.js'

/**
 * All wedding database access goes through this object, so routes never build queries themselves.
 *
 * Stored record:
 * {
 *   slug: 'sai-krishna-weds-sri-lakshmi',   // unique, the public link
 *   status: 'draft' | 'review' | 'published' | 'archived',
 *   content: { ...everything the invitation shows },          // the only part guests receive
 *   client: { name, phone, email }, notes: '...',             // internal, never public
 *   previewToken: '...',                                       // private link for the client's review
 *   revision: 3,                                               // increases on every change
 *   createdAt, updatedAt, publishedAt, createdBy, updatedBy
 * }
 */

/** Links may only be renamed before they go live; a published link may already be shared on WhatsApp. */
export const SLUG_EDITABLE_STATUSES = Object.freeze(['draft', 'review'])

const PREVIEW_TOKEN_PATTERN = /^[A-Za-z0-9_-]{20,100}$/

export function newPreviewToken() {
  return randomBytes(24).toString('base64url')
}

function actor(staff) {
  return staff ? { id: staff._id, name: staff.name } : null
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function isDuplicateSlug(error) {
  return error?.code === 11000 && Boolean(error.keyPattern?.slug ?? /slug/.test(error.message))
}

function slugTaken(slug) {
  return new AppError(409, 'SLUG_TAKEN', `The link "${slug}" is already used by another wedding.`, {
    fields: [{ path: 'slug', message: 'This link is already in use.' }],
  })
}

/** The full record as the admin app sees it. */
export function toAdminRecord(record) {
  return {
    id: record._id.toHexString(),
    slug: record.slug,
    status: record.status,
    revision: record.revision,
    content: record.content,
    client: record.client ?? {},
    notes: record.notes ?? '',
    previewToken: record.previewToken,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    publishedAt: record.publishedAt ?? null,
    createdBy: record.createdBy ? { name: record.createdBy.name } : null,
    updatedBy: record.updatedBy ? { name: record.updatedBy.name } : null,
  }
}

function toSummary(record) {
  return {
    id: record._id.toHexString(),
    slug: record.slug,
    status: record.status,
    groomName: record.content?.groom?.displayName ?? '',
    brideName: record.content?.bride?.displayName ?? '',
    muhurtham: record.content?.muhurtham?.datetime ?? null,
    timeZone: record.content?.timeZone ?? null,
    clientName: record.client?.name ?? '',
    updatedAt: record.updatedAt,
    updatedBy: record.updatedBy ? { name: record.updatedBy.name } : null,
  }
}

export function createWeddingRepository(db) {
  const weddings = db.collection(COLLECTIONS.weddings)

  async function findRecord(id) {
    const record = id ? await weddings.findOne({ _id: id }) : null
    if (!record) throw notFound()
    return record
  }

  /** Applies a change only if nobody else changed the wedding since `revision`. */
  async function updateAtRevision(id, revision, update) {
    const record = await weddings.findOneAndUpdate(
      { _id: id, revision },
      { ...update, $inc: { revision: 1 } },
      { returnDocument: 'after' },
    )
    if (record) return record
    await findRecord(id) // throws 404 if it was deleted meanwhile
    throw new AppError(409, 'REVISION_CONFLICT', 'Someone else changed this wedding while you were editing. Reload to see their changes.')
  }

  return {
    /** The guest-facing invitation, or null when the slug is unknown or the wedding is not published. */
    async findPublishedBySlug(slug) {
      const record = await weddings.findOne({ slug, status: 'published' }, { projection: { _id: 0, slug: 1, content: 1 } })
      return toPublicWedding(record)
    },

    /** What the private preview link shows: any wedding that is not archived. */
    async findPreview(token) {
      if (typeof token !== 'string' || !PREVIEW_TOKEN_PATTERN.test(token)) return null
      const record = await weddings.findOne(
        { previewToken: token, status: { $ne: 'archived' } },
        { projection: { _id: 0, slug: 1, content: 1, status: 1 } },
      )
      return record ? { status: record.status, wedding: toPublicWedding(record) } : null
    },

    async list({ status = 'active', query = '', limit = 500 } = {}) {
      const filter = {}
      if (status === 'active') filter.status = { $in: ['draft', 'review', 'published'] }
      else if (WEDDING_STATUSES.includes(status)) filter.status = status

      const search = typeof query === 'string' ? query.trim().slice(0, 100) : ''
      if (search) {
        const pattern = new RegExp(escapeRegExp(search), 'i')
        filter.$or = [
          { slug: pattern },
          { 'content.groom.displayName': pattern },
          { 'content.bride.displayName': pattern },
          { 'client.name': pattern },
        ]
      }

      const records = await weddings
        .find(filter, { projection: { slug: 1, status: 1, 'content.groom.displayName': 1, 'content.bride.displayName': 1, 'content.muhurtham.datetime': 1, 'content.timeZone': 1, 'client.name': 1, updatedAt: 1, updatedBy: 1 } })
        .sort({ updatedAt: -1 })
        .limit(limit)
        .toArray()
      return records.map(toSummary)
    },

    async findById(id) {
      return toAdminRecord(await findRecord(id))
    },

    async isSlugAvailable(slug) {
      return !(await weddings.countDocuments({ slug }, { limit: 1 }))
    },

    /** `base`, or `base-2`, `base-3`… whichever is free. */
    async uniqueSlug(base) {
      const trimmed = base.slice(0, SLUG_MAX_LENGTH - 4).replace(/-+$/, '')
      for (let n = 1; n < 1000; n += 1) {
        const candidate = n === 1 ? trimmed : `${trimmed}-${n}`
        if (await this.isSlugAvailable(candidate)) return candidate
      }
      return `${trimmed.slice(0, SLUG_MAX_LENGTH - 9)}-${randomBytes(4).toString('hex')}`
    },

    async create({ slug, content, client = {}, notes = '', staff }) {
      const now = new Date()
      const record = {
        slug,
        status: 'draft',
        content,
        client,
        notes,
        previewToken: newPreviewToken(),
        revision: 1,
        createdAt: now,
        updatedAt: now,
        publishedAt: null,
        createdBy: actor(staff),
        updatedBy: actor(staff),
      }
      try {
        const { insertedId } = await weddings.insertOne(record)
        return toAdminRecord({ ...record, _id: insertedId })
      } catch (error) {
        if (isDuplicateSlug(error)) throw slugTaken(slug)
        throw error
      }
    },

    async update(id, { revision, slug, content, client, notes, staff }) {
      const current = await findRecord(id)
      if (current.revision !== revision) {
        throw new AppError(409, 'REVISION_CONFLICT', 'Someone else changed this wedding while you were editing. Reload to see their changes.')
      }
      if (slug !== current.slug && !SLUG_EDITABLE_STATUSES.includes(current.status)) {
        throw new AppError(409, 'SLUG_LOCKED', 'The link cannot change once the wedding is published. Move it back to draft first.', {
          fields: [{ path: 'slug', message: 'Locked while published.' }],
        })
      }
      try {
        const record = await updateAtRevision(id, revision, {
          $set: { slug, content, client, notes, updatedAt: new Date(), updatedBy: actor(staff) },
        })
        return toAdminRecord(record)
      } catch (error) {
        if (isDuplicateSlug(error)) throw slugTaken(slug)
        throw error
      }
    },

    async setStatus(id, { status, revision, staff }) {
      if (!WEDDING_STATUSES.includes(status)) throw new AppError(422, 'VALIDATION_FAILED', `Unknown status "${status}".`)
      const now = new Date()
      const $set = { status, updatedAt: now, updatedBy: actor(staff) }
      if (status === 'published') $set.publishedAt = now
      return toAdminRecord(await updateAtRevision(id, revision, { $set }))
    },

    /** Replaces the client's preview link; the old link stops working immediately. */
    async renewPreviewToken(id, { revision, staff }) {
      const $set = { previewToken: newPreviewToken(), updatedAt: new Date(), updatedBy: actor(staff) }
      return toAdminRecord(await updateAtRevision(id, revision, { $set }))
    },

    /** A new draft with the same content, for starting a similar invitation. Client details are not copied. */
    async duplicate(id, { staff }) {
      const source = await findRecord(id)
      const slug = await this.uniqueSlug(`${source.slug}-copy`)
      return this.create({ slug, content: structuredClone(source.content), staff })
    },

    /** The content of every wedding (to tell which uploaded files are still shown somewhere). */
    async listContents() {
      const records = await weddings.find({}, { projection: { content: 1 } }).toArray()
      return records.map((record) => record.content)
    },

    async remove(id) {
      const { deletedCount } = await weddings.deleteOne({ _id: id })
      if (!deletedCount) throw notFound()
    },

    /**
     * Stores a wedding by slug (used by the seed command).
     * Without `overwrite`, an existing wedding is left untouched, so re-running a seed never
     * discards changes made since.
     * @returns {Promise<'created' | 'updated' | 'skipped'>}
     */
    async save({ slug, status, content }, { overwrite = false } = {}) {
      if (!WEDDING_STATUSES.includes(status)) throw new Error(`Unknown wedding status "${status}".`)
      const now = new Date()
      const publishedAt = status === 'published' ? now : null

      if (!overwrite) {
        const result = await weddings.updateOne(
          { slug },
          {
            $setOnInsert: {
              slug,
              status,
              content,
              client: {},
              notes: '',
              previewToken: newPreviewToken(),
              revision: 1,
              createdAt: now,
              updatedAt: now,
              publishedAt,
            },
          },
          { upsert: true },
        )
        return result.upsertedCount ? 'created' : 'skipped'
      }

      const result = await weddings.updateOne(
        { slug },
        {
          $set: { status, content, updatedAt: now, publishedAt },
          $inc: { revision: 1 },
          $setOnInsert: { slug, client: {}, notes: '', previewToken: newPreviewToken(), createdAt: now },
        },
        { upsert: true },
      )
      return result.upsertedCount ? 'created' : 'updated'
    },
  }
}

/**
 * Brings records written by earlier versions up to date (Phase 2 records had no revision or preview token).
 * Safe to run on every start.
 */
export async function migrateWeddingRecords(db) {
  const weddings = db.collection(COLLECTIONS.weddings)
  await weddings.updateMany({ revision: { $exists: false } }, { $set: { revision: 1 } })
  const missingToken = await weddings.find({ previewToken: { $exists: false } }, { projection: { _id: 1 } }).toArray()
  for (const { _id } of missingToken) {
    await weddings.updateOne({ _id, previewToken: { $exists: false } }, { $set: { previewToken: newPreviewToken() } })
  }
}
