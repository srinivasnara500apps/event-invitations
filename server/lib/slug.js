/** Lower-case words joined by single hyphens, e.g. "sai-krishna-weds-sri-lakshmi". */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export const SLUG_MAX_LENGTH = 80

/**
 * Paths the site uses (or will use) for itself. A wedding may never take one of these,
 * otherwise its link would collide with the API, the admin panel or static files.
 */
export const RESERVED_SLUGS = new Set([
  'admin',
  'api',
  'assets',
  'audio',
  'favicon',
  'health',
  'images',
  'login',
  'logout',
  'preview',
  'robots',
  'sitemap',
  'static',
])

/** Returns the canonical slug, or null if the value can never be a wedding slug. */
export function normalizeSlug(value) {
  if (typeof value !== 'string') return null
  const slug = value.trim().toLowerCase()
  if (!slug || slug.length > SLUG_MAX_LENGTH) return null
  if (!SLUG_PATTERN.test(slug) || RESERVED_SLUGS.has(slug)) return null
  return slug
}

/** Turns free text into a slug candidate: "Sai Krishna weds Śrī Lakshmi" -> "sai-krishna-weds-sri-lakshmi". */
export function slugify(value, fallback = 'wedding') {
  const slug = String(value ?? '')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '')
  return slug && !RESERVED_SLUGS.has(slug) ? slug : fallback
}
