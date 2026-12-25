import { appConfig } from '@/config/app.config'
import { toDate } from '@/utils/date'
import { optimizeImage } from '../../server/lib/mediaUrl.js'
import { youTubeVideo } from '../../server/lib/youTube.js'
import { eventTypeOf } from '../../server/lib/eventTypes.js'

export class WeddingNotFoundError extends Error {
  constructor(slug) {
    super(`No wedding invitation found for "${slug}".`)
    this.name = 'WeddingNotFoundError'
    this.slug = slug
  }
}

/** The invitation could not be loaded (offline, timed out or a server problem); trying again may help. */
export class WeddingLoadError extends Error {
  constructor(message, { status = null, cause } = {}) {
    super(message, { cause })
    this.name = 'WeddingLoadError'
    this.status = status
  }
}

export class InvalidWeddingError extends Error {
  constructor(message) {
    super(message)
    this.name = 'InvalidWeddingError'
  }
}

const GALLERY_CATEGORIES = ['couple', 'bride', 'groom', 'prewedding', 'family', 'event']

function asArray(value) {
  return Array.isArray(value) ? value : []
}

function normalizePerson(person, role) {
  if (!person?.displayName) {
    throw new InvalidWeddingError(`The ${role} needs at least a displayName.`)
  }
  return {
    ...person,
    role,
    fullName: person.fullName || person.displayName,
    parents: person.parents ?? {},
    // Portraits are at most 15rem wide; 720px stays sharp on 3× phone screens.
    photo: person.photo?.src ? { ...person.photo, src: optimizeImage(person.photo.src, 720) } : null,
  }
}

/** The host of a non-wedding invitation: the birthday person, the family, the temple. */
function normalizeHost(host) {
  if (!host?.displayName) {
    throw new InvalidWeddingError('The invitation needs at least host.displayName.')
  }
  return {
    ...host,
    photo: host.photo?.src ? { ...host.photo, src: optimizeImage(host.photo.src, 720) } : null,
  }
}

/** The opening blessing; its optional picture (shown at most 13rem wide) is resized like the portraits. */
function normalizeBlessings(blessings) {
  if (!blessings) return null
  const { image, ...texts } = blessings
  return image?.src ? { ...texts, image: { ...image, src: optimizeImage(image.src, 720) } } : texts
}

function normalizeGallery(images, fallbackCategory) {
  return asArray(images)
    .filter((image) => image?.src)
    .map((image, index) => ({
      ...image,
      // Uploaded photos are resized by Cloudinary (other addresses are used as they are): carousel slides
      // are at most 20rem wide, and the full-screen viewer gets a larger copy.
      src: optimizeImage(image.src, 2000),
      thumb: optimizeImage(image.thumb || image.src, 900),
      id: image.id ?? `image-${index}`,
      category: GALLERY_CATEGORIES.includes(image.category) ? image.category : fallbackCategory,
      alt: image.alt || image.caption || 'Photograph',
    }))
}

function normalizeFunctions(functions) {
  return asArray(functions)
    .filter((fn) => fn?.name && toDate(fn.start))
    .map((fn, index) => ({ ...fn, id: fn.id ?? `function-${index}` }))
    .sort((a, b) => toDate(a.start) - toDate(b.start))
}

/**
 * Validates the essentials and fills optional fields with safe defaults,
 * so presentation components can rely on a predictable shape.
 */
export function normalizeWedding(raw) {
  if (!raw?.slug) throw new InvalidWeddingError('Wedding data is missing a slug.')
  if (!toDate(raw.muhurtham?.datetime)) {
    throw new InvalidWeddingError('Wedding data needs a valid muhurtham.datetime (ISO 8601 with offset).')
  }

  const eventType = eventTypeOf(raw)
  const wedding = eventType === 'wedding'

  return {
    ...raw,
    eventType,
    locale: raw.locale || appConfig.defaultLocale,
    timeZone: raw.timeZone || appConfig.defaultTimeZone,
    timeZoneLabel: raw.timeZoneLabel || '',
    // A wedding has a groom and a bride; every other event type has a host instead.
    groom: wedding ? normalizePerson(raw.groom, 'groom') : null,
    bride: wedding ? normalizePerson(raw.bride, 'bride') : null,
    host: wedding ? null : normalizeHost(raw.host),
    blessings: normalizeBlessings(raw.blessings),
    muhurtham: {
      durationMinutes: appConfig.defaultEventDurationMinutes,
      ...raw.muhurtham,
    },
    functions: normalizeFunctions(raw.functions),
    gallery: normalizeGallery(raw.gallery, wedding ? 'couple' : 'event'),
    venue: raw.venue ?? null,
    rsvp: raw.rsvp ? { ...raw.rsvp, contacts: asArray(raw.rsvp.contacts).filter((c) => c?.whatsapp) } : null,
    // A YouTube video link plays as background music through YouTube's player kept out of sight.
    music: raw.music?.src
      ? { volume: appConfig.music.defaultVolume, ...raw.music, youTube: youTubeVideo(raw.music.src) }
      : null,
    familyMessage: raw.familyMessage ?? null,
    closing: raw.closing ?? {},
  }
}

/** Slow mobile networks get generous time, but a guest should never wait on a spinner forever. */
const REQUEST_TIMEOUT_MS = 20_000

/** Same rule the server applies; anything else cannot be a wedding, so it is "not found" without a request. */
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const PREVIEW_TOKEN_PATTERN = /^[A-Za-z0-9_-]{20,100}$/

/** Must match INITIAL_DATA_ID in server/lib/pageMeta.js. */
const INITIAL_DATA_ID = 'initial-wedding'

/**
 * The server embeds the invitation in the page it sends, so the first load needs no API request.
 * The element says which page it belongs to (`slug:…` or `preview:…`) and is consumed on first use;
 * later navigations always ask the API for fresh data.
 */
function takeEmbedded(key) {
  if (typeof document === 'undefined') return null
  const element = document.getElementById(INITIAL_DATA_ID)
  if (!element) return null
  element.remove()
  if (element.dataset.key !== key) return null
  try {
    return JSON.parse(element.textContent)
  } catch (error) {
    console.warn('[invitation] Embedded invitation data was unreadable; loading it from the API instead.', error)
    return null
  }
}

/**
 * GET a JSON resource with a timeout and cancellation.
 * @returns {Promise<{ notFound: true } | { notFound: false, data: unknown }>}
 */
async function fetchJson(path, signal) {
  // One controller covers both the caller's cancellation and our timeout (AbortSignal.any is too new for Safari 15/16).
  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, REQUEST_TIMEOUT_MS)
  const cancel = () => controller.abort(signal.reason)
  if (signal?.aborted) cancel()
  else signal?.addEventListener('abort', cancel, { once: true })

  try {
    const response = await fetch(`${appConfig.apiBaseUrl}${path}`, { signal: controller.signal })
    if (response.status === 404) return { notFound: true }
    if (!response.ok) {
      throw new WeddingLoadError(`The invitation service answered ${response.status}.`, { status: response.status })
    }
    return { notFound: false, data: await response.json() }
  } catch (error) {
    if (error instanceof WeddingLoadError) throw error
    if (signal?.aborted) throw error
    const message = timedOut ? 'Loading the invitation timed out.' : 'The invitation could not be downloaded.'
    throw new WeddingLoadError(message, { cause: error })
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', cancel)
  }
}

/**
 * Loads a published wedding: from the data embedded in the page on first load, otherwise from the API.
 * @param {string} slug
 * @param {{ signal?: AbortSignal }} [options] abort to cancel, e.g. when the guest navigates away
 * @throws {WeddingNotFoundError} unknown or unpublished slug
 * @throws {WeddingLoadError} network failure, timeout or server error
 */
export async function getWeddingBySlug(slug, { signal } = {}) {
  const key = String(slug ?? '')
    .trim()
    .toLowerCase()
  if (!SLUG_PATTERN.test(key)) throw new WeddingNotFoundError(key)

  const embedded = takeEmbedded(`slug:${key}`)
  if (embedded) return normalizeWedding(embedded)

  const result = await fetchJson(`/weddings/${encodeURIComponent(key)}`, signal)
  if (result.notFound) throw new WeddingNotFoundError(key)
  return normalizeWedding(result.data)
}

/**
 * Loads a wedding through the client's private preview link (drafts included).
 * @returns {Promise<{ status: string, wedding: object }>}
 * @throws {WeddingNotFoundError} unknown, replaced or archived preview link
 */
export async function getWeddingPreview(token, { signal } = {}) {
  const key = String(token ?? '').trim()
  if (!PREVIEW_TOKEN_PATTERN.test(key)) throw new WeddingNotFoundError('preview')

  let payload = takeEmbedded(`preview:${key}`)
  if (!payload) {
    const result = await fetchJson(`/preview/${encodeURIComponent(key)}`, signal)
    if (result.notFound) throw new WeddingNotFoundError('preview')
    payload = result.data
  }
  return { status: payload.status, wedding: normalizeWedding(payload.wedding) }
}
