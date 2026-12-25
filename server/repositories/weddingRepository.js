import { randomBytes } from 'node:crypto'
import { AppError, notFound } from '../lib/errors.js'
import { SLUG_MAX_LENGTH } from '../lib/slug.js'
import { DEFAULT_EVENT_TYPE, isEventType } from '../lib/eventTypes.js'
import { toPublicWedding, WEDDING_STATUSES } from '../lib/weddingContent.js'

/**
 * All wedding database access goes through this object, so routes never build queries themselves.
 *
 * Table `weddings` (see ensureSchema in ../db.js), one row per wedding:
 *   id            text, a UUID (or the old MongoDB id for imported weddings; it names the upload folder)
 *   slug          unique, the public link, e.g. 'sai-krishna-weds-sri-lakshmi'
 *   status        'draft' | 'review' | 'published' | 'archived'
 *   content       jsonb, everything the invitation shows: the only part guests receive
 *   client, notes internal, never public
 *   preview_token private link for the client's review
 *   revision      increases on every change
 *   created_at, updated_at, published_at, created_by, updated_by ({ id, name } of a staff member)
 */

/** Links may only be renamed before they go live; a published link may already be shared on WhatsApp. */
export const SLUG_EDITABLE_STATUSES = Object.freeze(['draft', 'review'])

const PREVIEW_TOKEN_PATTERN = /^[A-Za-z0-9_-]{20,100}$/

export function newPreviewToken() {
  return randomBytes(24).toString('base64url')
}

function actor(staff) {
  return staff ? { id: staff.id, name: staff.name } : null
}

/** Makes `%`, `_` and `\` match themselves in an ILIKE pattern. */
function escapeLike(value) {
  return value.replace(/[\\%_]/g, '\\$&')
}

function isDuplicateSlug(error) {
  return error?.code === '23505' && /slug/.test(error.constraint_name ?? '')
}

function slugTaken(slug) {
  return new AppError(409, 'SLUG_TAKEN', `The link "${slug}" is already used by another wedding.`, {
    fields: [{ path: 'slug', message: 'This link is already in use.' }],
  })
}

/** The full record as the admin app sees it, from a `weddings` row. */
export function toAdminRecord(row) {
  return {
    id: row.id,
    slug: row.slug,
    status: row.status,
    revision: row.revision,
    content: row.content,
    client: row.client ?? {},
    notes: row.notes ?? '',
    previewToken: row.preview_token,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    publishedAt: row.published_at ?? null,
    createdBy: row.created_by ? { name: row.created_by.name } : null,
    updatedBy: row.updated_by ? { name: row.updated_by.name } : null,
  }
}

function toSummary(row) {
  return {
    id: row.id,
    slug: row.slug,
    status: row.status,
    eventType: isEventType(row.event_type) ? row.event_type : DEFAULT_EVENT_TYPE,
    groomName: row.groom_name ?? '',
    brideName: row.bride_name ?? '',
    hostName: row.host_name ?? '',
    eventTitle: row.event_title ?? '',
    muhurtham: row.muhurtham ?? null,
    timeZone: row.time_zone ?? null,
    clientName: row.client_name ?? '',
    updatedAt: row.updated_at,
    updatedBy: row.updated_by ? { name: row.updated_by.name } : null,
  }
}

/** @param {{ sql: import('postgres').Sql, schema: string }} db  the result of connectToDatabase */
export function createWeddingRepository({ sql, schema }) {
  const weddings = sql(`${schema}.weddings`)

  async function findRecord(id) {
    const [row] = id ? await sql`select * from ${weddings} where id = ${id}` : []
    if (!row) throw notFound()
    return row
  }

  /** Applies a change only if nobody else changed the wedding since `revision`. */
  async function updateAtRevision(id, revision, fields) {
    const [row] = await sql`
      update ${weddings} set ${sql(fields)}, revision = revision + 1
      where id = ${id} and revision = ${revision}
      returning *`
    if (row) return row
    await findRecord(id) // throws 404 if it was deleted meanwhile
    throw new AppError(409, 'REVISION_CONFLICT', 'Someone else changed this wedding while you were editing. Reload to see their changes.')
  }

  return {
    /** The guest-facing invitation, or null when the slug is unknown or the wedding is not published. */
    async findPublishedBySlug(slug) {
      const [row] = await sql`select slug, content from ${weddings} where slug = ${slug} and status = 'published'`
      return toPublicWedding(row ?? null)
    },

    /** What the private preview link shows: any wedding that is not archived. */
    async findPreview(token) {
      if (typeof token !== 'string' || !PREVIEW_TOKEN_PATTERN.test(token)) return null
      const [row] = await sql`
        select slug, content, status from ${weddings}
        where preview_token = ${token} and status <> 'archived'`
      return row ? { status: row.status, wedding: toPublicWedding(row) } : null
    },

    async list({ status = 'active', query = '', limit = 500 } = {}) {
      const conditions = []
      if (status === 'active') conditions.push(sql`status in ('draft', 'review', 'published')`)
      else if (WEDDING_STATUSES.includes(status)) conditions.push(sql`status = ${status}`)

      const search = typeof query === 'string' ? query.trim().slice(0, 100) : ''
      if (search) {
        const pattern = `%${escapeLike(search)}%`
        conditions.push(sql`(
          slug ilike ${pattern}
          or content -> 'groom' ->> 'displayName' ilike ${pattern}
          or content -> 'bride' ->> 'displayName' ilike ${pattern}
          or content -> 'host' ->> 'displayName' ilike ${pattern}
          or content -> 'host' ->> 'title' ilike ${pattern}
          or client ->> 'name' ilike ${pattern}
        )`)
      }
      const where = conditions.length
        ? sql`where ${conditions.reduce((all, condition) => sql`${all} and ${condition}`)}`
        : sql``

      const rows = await sql`
        select id, slug, status, updated_at, updated_by,
          content -> 'groom' ->> 'displayName' as groom_name,
          content -> 'bride' ->> 'displayName' as bride_name,
          content ->> 'eventType' as event_type,
          content -> 'host' ->> 'displayName' as host_name,
          content -> 'host' ->> 'title' as event_title,
          content -> 'muhurtham' ->> 'datetime' as muhurtham,
          content ->> 'timeZone' as time_zone,
          client ->> 'name' as client_name
        from ${weddings} ${where}
        order by updated_at desc
        limit ${limit}`
      return rows.map(toSummary)
    },

    async findById(id) {
      return toAdminRecord(await findRecord(id))
    },

    async isSlugAvailable(slug) {
      const rows = await sql`select 1 from ${weddings} where slug = ${slug} limit 1`
      return rows.length === 0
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
      const row = {
        slug,
        status: 'draft',
        content,
        client,
        notes,
        preview_token: newPreviewToken(),
        revision: 1,
        created_at: now,
        updated_at: now,
        published_at: null,
        created_by: actor(staff),
        updated_by: actor(staff),
      }
      try {
        const [created] = await sql`insert into ${weddings} ${sql(row)} returning *`
        return toAdminRecord(created)
      } catch (error) {
        if (isDuplicateSlug(error)) throw slugTaken(slug)
        throw error
      }
    },

    async update(id, { revision, slug, content, client = {}, notes = '', staff }) {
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
        const row = await updateAtRevision(id, revision, {
          slug,
          content,
          client,
          notes,
          updated_at: new Date(),
          updated_by: actor(staff),
        })
        return toAdminRecord(row)
      } catch (error) {
        if (isDuplicateSlug(error)) throw slugTaken(slug)
        throw error
      }
    },

    async setStatus(id, { status, revision, staff }) {
      if (!WEDDING_STATUSES.includes(status)) throw new AppError(422, 'VALIDATION_FAILED', `Unknown status "${status}".`)
      const now = new Date()
      const fields = { status, updated_at: now, updated_by: actor(staff) }
      if (status === 'published') fields.published_at = now
      return toAdminRecord(await updateAtRevision(id, revision, fields))
    },

    /** Replaces the client's preview link; the old link stops working immediately. */
    async renewPreviewToken(id, { revision, staff }) {
      const fields = { preview_token: newPreviewToken(), updated_at: new Date(), updated_by: actor(staff) }
      return toAdminRecord(await updateAtRevision(id, revision, fields))
    },

    /** A new draft with the same content, for starting a similar invitation. Client details are not copied. */
    async duplicate(id, { staff }) {
      const source = await findRecord(id)
      const slug = await this.uniqueSlug(`${source.slug}-copy`)
      return this.create({ slug, content: structuredClone(source.content), staff })
    },

    /** The content of every wedding (to tell which uploaded files are still shown somewhere). */
    async listContents() {
      const rows = await sql`select content from ${weddings}`
      return rows.map((row) => row.content)
    },

    async remove(id) {
      const result = await sql`delete from ${weddings} where id = ${id}`
      if (!result.count) throw notFound()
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
      const row = {
        slug,
        status,
        content,
        client: {},
        notes: '',
        preview_token: newPreviewToken(),
        revision: 1,
        created_at: now,
        updated_at: now,
        published_at: status === 'published' ? now : null,
      }

      if (!overwrite) {
        const inserted = await sql`insert into ${weddings} ${sql(row)} on conflict (slug) do nothing returning id`
        return inserted.length ? 'created' : 'skipped'
      }

      // Written out in full: the driver's insert helper does not follow a table alias.
      const [result] = await sql`
        insert into ${weddings} as w
          (slug, status, content, client, notes, preview_token, revision, created_at, updated_at, published_at)
        values
          (${row.slug}, ${row.status}, ${row.content}, ${row.client}, ${row.notes}, ${row.preview_token},
           ${row.revision}, ${row.created_at}, ${row.updated_at}, ${row.published_at})
        on conflict (slug) do update set
          status = excluded.status,
          content = excluded.content,
          updated_at = excluded.updated_at,
          published_at = excluded.published_at,
          revision = w.revision + 1
        returning (xmax = 0) as inserted`
      return result.inserted ? 'created' : 'updated'
    },
  }
}
