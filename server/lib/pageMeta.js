import { SHARE_CARD, isCloudinaryUrl, shareCardImage } from './mediaUrl.js'

/**
 * Builds the <head> tags that link previews read. WhatsApp, Facebook and others fetch the
 * page without running JavaScript, so each couple's names and photo must be in the HTML itself.
 *
 * index.html marks the replaceable block with these comments; the default tags between them
 * are kept for the home page and unknown addresses.
 */
export const META_START = '<!--app-meta:start-->'
export const META_END = '<!--app-meta:end-->'

/** Element id the frontend reads the embedded invitation from (src/services/weddingService.js). */
export const INITIAL_DATA_ID = 'initial-wedding'

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

/** Escapes text for use in HTML content and double-quoted attributes. */
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => HTML_ESCAPES[char])
}

function clean(value) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : ''
}

/** "Friday, 26 February 2027" in the wedding's own time zone, or '' if the date is unusable. */
function formatLongDate(iso, { timeZone, locale }) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  try {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat(locale, { timeZone, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
        .formatToParts(date)
        .map((part) => [part.type, part.value]),
    )
    return `${parts.weekday}, ${parts.day} ${parts.month} ${parts.year}`
  } catch {
    return ''
  }
}

/** Title and description for a wedding, from its meta block or generated from the couple and date. */
export function describeWedding(wedding) {
  const groom = clean(wedding.groom?.displayName)
  const bride = clean(wedding.bride?.displayName)
  const couple = [groom, bride].filter(Boolean)
  const date = formatLongDate(wedding.muhurtham?.datetime, {
    timeZone: wedding.timeZone || 'Asia/Kolkata',
    locale: wedding.locale || 'en-IN',
  })

  const title =
    clean(wedding.meta?.title) || (couple.length === 2 ? `${groom} weds ${bride} · Wedding Invitation` : 'Wedding Invitation')
  const description =
    clean(wedding.meta?.description) ||
    `You are warmly invited to the wedding${couple.length === 2 ? ` of ${groom} and ${bride}` : ''}${date ? ` on ${date}` : ''}.`

  return { title, description }
}

/**
 * JSON that is safe inside a <script> element: "<", ">" and "&" are escaped, so text such as
 * "</script>" in a couple's message can never end the element early.
 */
export function serializeForScript(value) {
  return JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`)
}

/** Resolves a root-relative or absolute URL against the site address; only http(s) results are returned. */
export function toAbsoluteUrl(value, siteUrl) {
  if (typeof value !== 'string' || !value.trim()) return ''
  try {
    const url = new URL(value.trim(), `${siteUrl}/`)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : ''
  } catch {
    return ''
  }
}

function metaTag(attribute, key, content) {
  return `<meta ${attribute}="${escapeHtml(key)}" content="${escapeHtml(content)}" />`
}

function positiveInteger(value) {
  const number = Number(value)
  return Number.isInteger(number) && number > 0 ? number : null
}

/**
 * The picture for link previews. The link-preview image chosen in the admin panel comes first; without
 * one, an uploaded photo is used (the couple's gallery photos first, then any gallery photo, then the
 * groom's or bride's photo). Uploaded photos are cropped by Cloudinary to the 1200×630 card that
 * WhatsApp and Facebook show, centred on faces.
 * @returns {{ src: string, width?: unknown, height?: unknown, alt?: string } | null}
 */
export function pickShareImage(wedding) {
  const chosen = typeof wedding.meta?.image === 'string' ? { src: wedding.meta.image } : wedding.meta?.image
  if (chosen?.src) {
    return isCloudinaryUrl(chosen.src) ? { ...chosen, src: shareCardImage(chosen.src), ...SHARE_CARD } : chosen
  }
  const gallery = Array.isArray(wedding.gallery) ? wedding.gallery : []
  const candidates = [
    ...gallery.filter((photo) => photo?.category === 'couple'),
    ...gallery,
    wedding.groom?.photo,
    wedding.bride?.photo,
  ]
  const photo = candidates.find((candidate) => isCloudinaryUrl(candidate?.src))
  return photo ? { src: shareCardImage(photo.src), ...SHARE_CARD, alt: photo.alt } : null
}

/**
 * Head tags for one wedding page.
 * A `meta.image` from elsewhere should be a JPEG or PNG of about 1200×630 and under 300 KB (WhatsApp does not
 * show SVG previews); uploaded photos are converted automatically (see pickShareImage).
 *
 * @param {object} wedding  public wedding data
 * @param {object} options
 * @param {string} options.siteUrl      site origin, for absolute links
 * @param {string} [options.pageUrl]    address of this page (defaults to the public invitation link)
 * @param {string} [options.titlePrefix] e.g. "Preview · " for the client's review link
 * @param {string} [options.dataKey]    which page the embedded data belongs to (read by the frontend)
 * @param {unknown} [options.payload]   what to embed (defaults to the wedding itself)
 */
export function buildWeddingHead(
  wedding,
  { siteUrl, pageUrl = `${siteUrl}/${wedding.slug}`, titlePrefix = '', dataKey = `slug:${wedding.slug}`, payload = wedding },
) {
  const described = describeWedding(wedding)
  const title = `${titlePrefix}${described.title}`
  const { description } = described
  const rawImage = pickShareImage(wedding)
  const imageUrl = toAbsoluteUrl(rawImage?.src, siteUrl)
  const width = positiveInteger(rawImage?.width)
  const height = positiveInteger(rawImage?.height)

  const tags = [
    `<title>${escapeHtml(title)}</title>`,
    metaTag('name', 'description', description),
    metaTag('name', 'robots', 'noindex, nofollow'),
    `<link rel="canonical" href="${escapeHtml(pageUrl)}" />`,
    metaTag('property', 'og:type', 'website'),
    metaTag('property', 'og:title', title),
    metaTag('property', 'og:description', description),
    metaTag('property', 'og:url', pageUrl),
    metaTag('property', 'og:locale', (wedding.locale || 'en-IN').replace('-', '_')),
  ]

  if (imageUrl) {
    tags.push(metaTag('property', 'og:image', imageUrl))
    if (width && height) {
      tags.push(metaTag('property', 'og:image:width', String(width)), metaTag('property', 'og:image:height', String(height)))
    }
    tags.push(metaTag('property', 'og:image:alt', clean(rawImage.alt) || title))
  }
  tags.push(metaTag('name', 'twitter:card', imageUrl ? 'summary_large_image' : 'summary'))

  // The invitation data travels with the page, so the app can open without a second request
  // (a <link rel="preload"> would not help here: iOS WebKit, used by WhatsApp, downloads the data twice).
  tags.push(
    `<script type="application/json" id="${INITIAL_DATA_ID}" data-key="${escapeHtml(dataKey)}">${serializeForScript(payload)}</script>`,
  )

  return tags.join('\n    ')
}

/**
 * Replaces the marked block in the HTML template with `headHtml`.
 * Returns the template unchanged when the markers are missing, so a template edit can never take the site down.
 */
export function injectHead(template, headHtml) {
  const start = template.indexOf(META_START)
  const end = template.indexOf(META_END)
  if (start === -1 || end === -1 || end < start) return template
  return `${template.slice(0, start + META_START.length)}\n    ${headHtml}\n    ${template.slice(end)}`
}

export function hasMetaMarkers(template) {
  const start = template.indexOf(META_START)
  return start !== -1 && template.indexOf(META_END) > start
}
