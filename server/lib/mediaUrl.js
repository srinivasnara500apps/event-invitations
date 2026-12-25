/**
 * Cloudinary delivery addresses. Shared by the server (link-preview images) and the browser (guest pages,
 * admin thumbnails), so it uses no Node APIs.
 *
 * An uploaded file is stored as its plain address, e.g.
 *   https://res.cloudinary.com/<cloud>/image/upload/v1712345678/wedding-invitations/<wedding id>/abc.jpg
 * and a transformation is inserted when it is shown, e.g. .../upload/f_auto,q_auto,c_limit,w_1200/v1712345678/...
 */

const CLOUDINARY_UPLOAD = /^https:\/\/res\.cloudinary\.com\/([^/]+)\/(image|video)\/upload\/(.+)$/
const VERSION = /^v\d+$/
// A transformation segment is a comma-separated list of key_value parts, such as "c_fill,w_400" or "f_auto".
const TRANSFORMATION = /^[a-z]{1,3}_[^/,]+(?:,[a-z]{1,3}_[^/,]+)*$/

/** Splits a Cloudinary upload address into its parts, or returns null for any other address. */
export function parseCloudinaryUrl(value) {
  if (typeof value !== 'string') return null
  const match = CLOUDINARY_UPLOAD.exec(value.trim())
  if (!match) return null
  const [, cloudName, resourceType, rest] = match
  const segments = rest.split(/[?#]/)[0].split('/')
  const versionIndex = segments.findIndex((segment) => VERSION.test(segment))
  let start = versionIndex + 1
  if (versionIndex === -1) {
    start = 0
    while (start < segments.length - 1 && TRANSFORMATION.test(segments[start])) start += 1
  }
  const path = segments.slice(start).join('/')
  if (!path) return null
  const dot = path.lastIndexOf('.')
  // Images and audio keep their format outside the public id ("folder/name.jpg" -> "folder/name").
  const publicId = dot > path.lastIndexOf('/') ? path.slice(0, dot) : path
  return {
    cloudName,
    resourceType,
    publicId: decodeURIComponent(publicId),
    transformations: segments.slice(0, versionIndex === -1 ? start : versionIndex),
    version: versionIndex === -1 ? null : segments[versionIndex],
    format: dot > path.lastIndexOf('/') ? path.slice(dot + 1) : '',
  }
}

export function isCloudinaryUrl(value) {
  return parseCloudinaryUrl(value) !== null
}

/**
 * Adds a transformation as the last step before the file, so it applies after any transformation
 * already in the address. Other addresses are returned unchanged.
 */
export function withTransformation(value, transformation) {
  const parsed = parseCloudinaryUrl(value)
  if (!parsed || parsed.resourceType !== 'image') return value
  const trimmed = value.trim()
  const marker = `/${parsed.resourceType}/upload/`
  const head = trimmed.slice(0, trimmed.indexOf(marker) + marker.length)
  const existing = parsed.transformations.length ? `${parsed.transformations.join('/')}/` : ''
  const tail = trimmed.slice(head.length + existing.length)
  return `${head}${existing}${transformation}/${tail}`
}

/** A photo sized for display: modern format (WebP/AVIF where supported), automatic quality, at most `width` wide. */
export function optimizeImage(value, width) {
  return withTransformation(value, `f_auto,q_auto,c_limit,w_${Math.round(width)}`)
}

/** WhatsApp/Facebook preview card: 1200×630 JPEG, cropped around faces. */
export const SHARE_CARD = Object.freeze({ width: 1200, height: 630 })

export function shareCardImage(value) {
  return withTransformation(value, `c_fill,g_faces,w_${SHARE_CARD.width},h_${SHARE_CARD.height},f_jpg,q_auto`)
}
