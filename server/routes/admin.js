import express, { Router } from 'express'
import { CloudinaryError, UPLOAD_KINDS } from '../lib/cloudinary.js'
import { AppError, validationFailed } from '../lib/errors.js'
import { verifyAgainstDecoy, verifyPassword } from '../lib/password.js'
import { createRateLimiter } from '../lib/rateLimiter.js'
import { DEFAULT_EVENT_TYPE, EVENT_TYPES, slugSource } from '../lib/eventTypes.js'
import { isoDateTime, oneOf, refine, sanitize, object, text } from '../lib/schema.js'
import { normalizeSlug, slugify } from '../lib/slug.js'
import { createEventContent, sanitizeRecordDetails, sanitizeWeddingContent } from '../lib/weddingContent.js'
import { removeWeddingMedia } from '../lib/weddingMedia.js'
import { normalizeEmail, SESSION_LIFETIME_MS, toRecordId, toStaffProfile } from '../repositories/staffRepository.js'
import { sendApiError } from './api.js'

export const SESSION_COOKIE = 'wi_admin'
const COOKIE_PATH = '/api/admin'

export function readCookie(header, name) {
  for (const part of String(header ?? '').split(';')) {
    const index = part.indexOf('=')
    if (index !== -1 && part.slice(0, index).trim() === name) {
      try {
        return decodeURIComponent(part.slice(index + 1).trim())
      } catch {
        return null
      }
    }
  }
  return null
}

/**
 * A new invitation: a wedding needs the groom's and bride's names; every other type needs the host's name
 * (birthday person, family, temple), and temple events and other occasions also need the occasion's name.
 */
const newWeddingRule = refine(
  object(
    {
      eventType: oneOf(EVENT_TYPES, { fallback: DEFAULT_EVENT_TYPE }),
      groomName: text({ max: 60 }),
      brideName: text({ max: 60 }),
      hostName: text({ max: 80 }),
      eventTitle: text({ max: 120 }),
      datetime: isoDateTime({ required: true }),
      timeZone: text({ max: 64 }),
      slug: text({ max: 80 }),
    },
    { required: true },
  ),
  (input, path, ctx) => {
    const needed =
      input.eventType === 'wedding'
        ? ['groomName', 'brideName']
        : ['hostName', ...(['temple', 'special'].includes(input.eventType) ? ['eventTitle'] : [])]
    for (const key of needed) {
      if (!input[key]) ctx.error([...path, key], 'This field is required.')
    }
  },
)

function slugError(message) {
  return { path: 'slug', message }
}

/**
 * The staff-only API behind the admin panel. Every route except sign-in needs a valid session cookie.
 * The cookie is HttpOnly, SameSite=Strict and limited to /api/admin; changes must also come from this
 * site's own pages (Origin check), so other websites cannot act on a signed-in person's behalf.
 */
export function createAdminRouter({ weddings, staff, cloudinary = null, publicSiteUrl = '', logger = console }) {
  const router = Router()
  // Repeated wrong passwords are slowed down per address and per account.
  const ipLimiter = createRateLimiter({ max: 20, windowMs: 15 * 60 * 1000 })
  const accountLimiter = createRateLimiter({ max: 8, windowMs: 15 * 60 * 1000 })

  const allowedOrigins = new Set(publicSiteUrl ? [new URL(publicSiteUrl).origin] : [])

  function setSessionCookie(req, res, token) {
    res.cookie(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'strict',
      secure: req.secure || publicSiteUrl.startsWith('https:'),
      path: COOKIE_PATH,
      maxAge: SESSION_LIFETIME_MS,
    })
  }

  function clearSessionCookie(res) {
    res.clearCookie(SESSION_COOKIE, { path: COOKIE_PATH })
  }

  /** The address guests use, so links copied in the admin panel work outside this network too. */
  function siteUrl(req) {
    return publicSiteUrl || `${req.protocol}://${req.get('host')}`
  }

  /** What the admin panel needs to know about the signed-in person and this server. */
  function sessionInfo(req, member) {
    return { staff: toStaffProfile(member), siteUrl: siteUrl(req), uploads: Boolean(cloudinary) }
  }

  router.use((req, res, next) => {
    res.set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' })
    next()
  })

  // Changes are only accepted from pages of this site.
  router.use((req, res, next) => {
    if (req.method === 'GET' || req.method === 'HEAD') return next()
    const origin = req.get('origin')
    let sameSite = false
    try {
      const url = new URL(origin)
      sameSite = url.host === req.get('host') || allowedOrigins.has(url.origin)
    } catch {
      sameSite = false
    }
    if (!sameSite) return sendApiError(res, 403, 'FORBIDDEN_ORIGIN', 'This request did not come from the admin panel.')
    next()
  })

  router.use(express.json({ limit: '300kb' }))

  async function requireStaff(req, res, next) {
    const token = readCookie(req.headers.cookie, SESSION_COOKIE)
    const session = token ? await staff.findSession(token) : null
    if (!session) {
      if (token) clearSessionCookie(res)
      return sendApiError(res, 401, 'UNAUTHENTICATED', 'Please sign in to continue.')
    }
    req.staff = session.staff
    if (session.refreshed) setSessionCookie(req, res, token)
    next()
  }

  function requireAdmin(req, res, next) {
    if (req.staff.role !== 'admin') return sendApiError(res, 403, 'FORBIDDEN', 'Only admins can do this.')
    next()
  }

  // ---- Sign in / out ------------------------------------------------------------------------

  router.post('/session', async (req, res) => {
    const email = normalizeEmail(req.body?.email)
    const password = req.body?.password
    const fields = []
    if (!email) fields.push({ path: 'email', message: 'Enter your email.' })
    if (typeof password !== 'string' || !password) fields.push({ path: 'password', message: 'Enter your password.' })
    if (fields.length) throw validationFailed(fields)

    const ipKey = req.ip ?? 'unknown'
    const wait = Math.max(ipLimiter.blockedFor(ipKey), accountLimiter.blockedFor(email))
    if (wait) {
      res.set('Retry-After', String(wait))
      return sendApiError(res, 429, 'TOO_MANY_ATTEMPTS', `Too many attempts. Try again in ${Math.ceil(wait / 60)} minute(s).`)
    }

    const member = await staff.findByEmail(email)
    const valid = member?.active ? await verifyPassword(password, member.passwordHash) : await verifyAgainstDecoy(password)
    if (!valid) {
      ipLimiter.hit(ipKey)
      accountLimiter.hit(email)
      logger.warn(`[admin] Failed sign-in for ${email} from ${ipKey}`)
      return sendApiError(res, 401, 'INVALID_CREDENTIALS', 'The email or password is incorrect.')
    }

    accountLimiter.reset(email)
    const token = await staff.createSession(member.id, { userAgent: req.get('user-agent') })
    await staff.recordLogin(member.id)
    setSessionCookie(req, res, token)
    res.json(sessionInfo(req, member))
  })

  router.get('/session', requireStaff, (req, res) => {
    res.json(sessionInfo(req, req.staff))
  })

  router.delete('/session', async (req, res) => {
    const token = readCookie(req.headers.cookie, SESSION_COOKIE)
    if (token) await staff.deleteSession(token)
    clearSessionCookie(res)
    res.status(204).end()
  })

  router.use(requireStaff)

  // ---- Weddings -----------------------------------------------------------------------------

  function weddingId(req) {
    const id = toRecordId(req.params.id)
    if (!id) throw new AppError(404, 'NOT_FOUND', 'This wedding no longer exists.')
    return id
  }

  function revisionFrom(body) {
    if (!Number.isInteger(body?.revision) || body.revision < 1) {
      throw new AppError(422, 'VALIDATION_FAILED', 'The request is missing the wedding revision. Reload the page and try again.')
    }
    return body.revision
  }

  router.get('/weddings', async (req, res) => {
    const weddingsList = await weddings.list({ status: String(req.query.status ?? 'active'), query: String(req.query.q ?? '') })
    res.json({ weddings: weddingsList })
  })

  /** Is a link free? Used while typing in the "new wedding" form. */
  router.get('/slugs/:slug', async (req, res) => {
    const slug = normalizeSlug(req.params.slug)
    res.json({ slug, valid: Boolean(slug), available: slug ? await weddings.isSlugAvailable(slug) : false })
  })

  router.post('/weddings', async (req, res) => {
    const { value: input, errors } = sanitize(newWeddingRule, req.body)
    let slug = null
    if (input.slug !== undefined) {
      slug = normalizeSlug(input.slug)
      if (!slug) errors.push(slugError('Use lower-case letters, numbers and single hyphens (not a reserved word such as "admin").'))
    }
    if (errors.length) throw validationFailed(errors)

    const draft = createEventContent({
      eventType: input.eventType,
      groomName: input.groomName,
      brideName: input.brideName,
      hostName: input.hostName,
      eventTitle: input.eventTitle,
      datetime: input.datetime,
      timeZone: input.timeZone || 'Asia/Kolkata',
    })
    const { content, errors: contentErrors } = sanitizeWeddingContent(draft)
    if (contentErrors.length) throw validationFailed(contentErrors)

    // Names written only in Telugu script give no Latin letters: such links become "wedding" or "invitation".
    if (!slug) slug = await weddings.uniqueSlug(slugify(slugSource(input), input.eventType === 'wedding' ? 'wedding' : 'invitation'))
    const record = await weddings.create({ slug, content, staff: req.staff })
    res.status(201).json({ wedding: record })
  })

  router.get('/weddings/:id', async (req, res) => {
    res.json({ wedding: await weddings.findById(weddingId(req)) })
  })

  router.put('/weddings/:id', async (req, res) => {
    const id = weddingId(req)
    const revision = revisionFrom(req.body)
    const slug = normalizeSlug(req.body?.slug)
    const { content, errors } = sanitizeWeddingContent(req.body?.content)
    const { details, errors: detailErrors } = sanitizeRecordDetails({ client: req.body?.client, notes: req.body?.notes })
    const fields = [...errors, ...detailErrors]
    if (!slug) fields.unshift(slugError('Use lower-case letters, numbers and single hyphens (not a reserved word such as "admin").'))
    if (fields.length) throw validationFailed(fields)

    const record = await weddings.update(id, { revision, slug, content, ...details, staff: req.staff })
    res.json({ wedding: record })
  })

  router.post('/weddings/:id/status', async (req, res) => {
    const record = await weddings.setStatus(weddingId(req), {
      status: req.body?.status,
      revision: revisionFrom(req.body),
      staff: req.staff,
    })
    res.json({ wedding: record })
  })

  router.post('/weddings/:id/preview-link', async (req, res) => {
    const record = await weddings.renewPreviewToken(weddingId(req), { revision: revisionFrom(req.body), staff: req.staff })
    res.json({ wedding: record })
  })

  router.post('/weddings/:id/duplicate', async (req, res) => {
    res.status(201).json({ wedding: await weddings.duplicate(weddingId(req), { staff: req.staff }) })
  })

  /**
   * Permission to upload one photo or music file for a wedding, straight from the browser to Cloudinary.
   * The signed fields fix the folder and file types; the file itself never passes through this server.
   */
  router.post('/weddings/:id/uploads', async (req, res) => {
    if (!cloudinary) {
      return sendApiError(res, 503, 'UPLOADS_DISABLED', 'Uploads are not set up on this server yet. Paste a web address instead.')
    }
    const kind = req.body?.kind
    if (typeof kind !== 'string' || !Object.hasOwn(UPLOAD_KINDS, kind)) {
      throw validationFailed([{ path: 'kind', message: 'Choose a photo, a music file or a video.' }])
    }
    const id = weddingId(req)
    // Uploads go into the wedding's own folder, so the wedding must exist.
    await weddings.findById(id)
    try {
      res.json({ upload: await cloudinary.signUpload({ weddingId: String(id), kind }) })
    } catch (error) {
      if (!(error instanceof CloudinaryError)) throw error
      // Only the first upload asks Cloudinary something (how the account files uploads).
      logger.warn(`[media] Could not prepare an upload: ${error.message}`)
      sendApiError(res, 503, 'UPLOADS_UNAVAILABLE', 'Could not reach Cloudinary to prepare the upload. Try again in a moment.')
    }
  })

  /**
   * Deletes a wedding, then its uploaded photos and music (files another wedding still shows are kept).
   * The wedding is gone even if Cloudinary cannot be reached; `media` reports how the clean-up went.
   */
  router.delete('/weddings/:id', requireAdmin, async (req, res) => {
    const id = weddingId(req)
    const record = await weddings.findById(id)
    await weddings.remove(id)

    let media = null
    if (cloudinary) {
      media = await removeWeddingMedia({
        weddingId: String(id),
        content: record.content,
        otherContents: await weddings.listContents(),
        cloudinary,
        logger,
      })
    }
    res.json({ deleted: true, media })
  })

  router.use((req, res) => sendApiError(res, 404, 'NOT_FOUND', 'Unknown admin endpoint.'))

  return router
}
