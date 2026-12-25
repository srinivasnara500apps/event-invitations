// The admin panel checks links with exactly the rules the server enforces.
export { normalizeSlug, slugify, SLUG_MAX_LENGTH } from '../../../server/lib/slug.js'

/** A short random code that makes a link hard to guess, e.g. "-k3x9". */
export function privateCode(length = 4) {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789'
  const bytes = crypto.getRandomValues(new Uint8Array(length))
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')
}
