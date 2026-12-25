import { randomBytes } from 'node:crypto'

/**
 * A small declarative sanitiser for form data.
 *
 * Every rule is a function `(value, path, ctx) => cleanValue | undefined`. Rules trim text, drop
 * blanks and report problems through `ctx.error(path, message)`. Objects keep only the keys in
 * their shape, so unknown or malicious fields (such as database operators) are never stored.
 */

const CONTROL_CHARACTERS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g

export function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/** Blank means "nothing entered": empty text, false, empty lists, or objects containing only blanks. */
export function isBlank(value) {
  if (value === undefined || value === null || value === '' || value === false) return true
  if (typeof value === 'string') return value.trim() === ''
  if (Array.isArray(value)) return value.every(isBlank)
  if (isPlainObject(value)) return Object.values(value).every(isBlank)
  return false
}

const REQUIRED = 'This field is required.'

/** Text. Single-line text has line breaks turned into spaces; inner spacing is kept (Telugu verses use it). */
export function text({ max = 200, required = false, multiline = false, pattern = null, patternMessage = '' } = {}) {
  return (value, path, ctx) => {
    if (value === undefined || value === null) {
      if (required) ctx.error(path, REQUIRED)
      return undefined
    }
    if (typeof value !== 'string') {
      ctx.error(path, 'Must be text.')
      return undefined
    }
    let clean = value.replace(CONTROL_CHARACTERS, '')
    clean = multiline ? clean.replace(/\r\n?/g, '\n').trim() : clean.replace(/[\r\n]+/g, ' ').trim()
    if (!clean) {
      if (required) ctx.error(path, REQUIRED)
      return undefined
    }
    if (clean.length > max) {
      ctx.error(path, `Keep this under ${max} characters (now ${clean.length}).`)
      return undefined
    }
    if (pattern && !pattern.test(clean)) {
      ctx.error(path, patternMessage)
      return undefined
    }
    return clean
  }
}

export function boolean() {
  return (value, path, ctx) => {
    if (value === undefined || value === null || value === '') return undefined
    if (typeof value !== 'boolean') {
      ctx.error(path, 'Must be yes or no.')
      return undefined
    }
    return value
  }
}

export function number({ min = -Infinity, max = Infinity, integer = false, required = false } = {}) {
  return (value, path, ctx) => {
    if (value === undefined || value === null || value === '') {
      if (required) ctx.error(path, REQUIRED)
      return undefined
    }
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      ctx.error(path, 'Must be a number.')
      return undefined
    }
    if (integer && !Number.isInteger(value)) {
      ctx.error(path, 'Must be a whole number.')
      return undefined
    }
    if (value < min || value > max) {
      ctx.error(path, `Must be between ${min} and ${max}.`)
      return undefined
    }
    return value
  }
}

export function oneOf(values, { required = false, fallback } = {}) {
  return (value, path, ctx) => {
    if (value === undefined || value === null || value === '') {
      if (required) ctx.error(path, REQUIRED)
      return fallback
    }
    if (!values.includes(value)) {
      ctx.error(path, `Choose one of: ${values.join(', ')}.`)
      return undefined
    }
    return value
  }
}

/** ISO 8601 date-time with an explicit UTC offset, so a muhurtham never shifts with the server's time zone. */
const ISO_WITH_OFFSET = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/

/** True for a well-formed ISO date-time with offset on a real calendar day (rejects e.g. 30 February). */
export function isIsoDateTime(value) {
  if (typeof value !== 'string' || !ISO_WITH_OFFSET.test(value) || Number.isNaN(Date.parse(value))) return false
  const [year, month, day] = value.slice(0, 10).split('-').map(Number)
  const calendarDay = new Date(Date.UTC(year, month - 1, day))
  return calendarDay.getUTCMonth() === month - 1 && calendarDay.getUTCDate() === day
}

export function isoDateTime({ required = false } = {}) {
  return (value, path, ctx) => {
    if (value === undefined || value === null || value === '') {
      if (required) ctx.error(path, REQUIRED)
      return undefined
    }
    if (!isIsoDateTime(value)) {
      ctx.error(path, 'Enter a valid date and time.')
      return undefined
    }
    return value
  }
}

/**
 * A web address: https/http, or a path on this site such as /images/photo.jpg.
 * `hosts` restricts absolute addresses to the given domains (and their subdomains).
 * `secure` is for things the page loads (photos, music, the map): the site's Content-Security-Policy,
 * and browsers on https pages, only load those over https.
 */
export function link({ required = false, hosts = null, max = 2000, secure = false } = {}) {
  const base = text({ max, required })
  return (value, path, ctx) => {
    const clean = base(value, path, ctx)
    if (clean === undefined) return undefined
    if (clean.startsWith('/') && !clean.startsWith('//')) {
      if (hosts) {
        ctx.error(path, `Use a full https address from ${hosts.join(' or ')}.`)
        return undefined
      }
      return clean
    }
    let url
    try {
      url = new URL(clean)
    } catch {
      ctx.error(path, 'Enter a full web address (https://…) or a path starting with /.')
      return undefined
    }
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      ctx.error(path, 'Only https:// and http:// addresses are allowed.')
      return undefined
    }
    if (secure && url.protocol !== 'https:') {
      ctx.error(path, 'Use an https:// address: browsers do not load photos, music or maps from http:// addresses.')
      return undefined
    }
    if (hosts && !hosts.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`))) {
      ctx.error(path, `The address must be on ${hosts.join(' or ')}.`)
      return undefined
    }
    return url.href
  }
}

/** A phone number for WhatsApp: stored as digits only, with the country code. */
export function phone({ required = false } = {}) {
  return (value, path, ctx) => {
    if (value === undefined || value === null || value === '') {
      if (required) ctx.error(path, REQUIRED)
      return undefined
    }
    if (typeof value !== 'string') {
      ctx.error(path, 'Must be text.')
      return undefined
    }
    if (/[^\d\s+()-]/.test(value)) {
      ctx.error(path, 'Use digits only, with the country code (e.g. 91 98765 43210).')
      return undefined
    }
    const digits = value.replace(/\D/g, '')
    if (!digits) {
      if (required) ctx.error(path, REQUIRED)
      return undefined
    }
    if (digits.length < 8 || digits.length > 15) {
      ctx.error(path, 'Enter the full number with the country code (8 to 15 digits).')
      return undefined
    }
    return digits
  }
}

export function email({ required = false } = {}) {
  return text({
    max: 254,
    required,
    pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    patternMessage: 'Enter a valid email address.',
  })
}

/** A stable item id used as a key when lists are reordered. Missing or malformed ids are generated. */
export function itemId() {
  return (value) => (typeof value === 'string' && /^[a-z0-9][a-z0-9_-]{0,59}$/i.test(value) ? value : newItemId())
}

export function newItemId() {
  return randomBytes(4).toString('hex')
}

/** A list. Blank items are dropped silently, so empty rows left in a form never cause errors. */
export function list(item, { max = 50, label = 'items' } = {}) {
  return (value, path, ctx) => {
    if (value === undefined || value === null) return undefined
    if (!Array.isArray(value)) {
      ctx.error(path, 'Must be a list.')
      return undefined
    }
    const kept = []
    value.forEach((entry, index) => {
      // A new, untouched row only has the id the editor gave it: treat it as blank.
      const content = isPlainObject(entry) ? Object.entries(entry).filter(([key]) => key !== 'id').map(([, v]) => v) : entry
      if (isBlank(content)) return
      const clean = item(entry, [...path, index], ctx)
      if (clean !== undefined) kept.push(clean)
    })
    if (kept.length > max) {
      ctx.error(path, `Up to ${max} ${label} are allowed.`)
      return kept.slice(0, max)
    }
    // Ids must be unique within a list, or reordering in the editor would confuse items.
    const seen = new Set()
    for (const entry of kept) {
      if (isPlainObject(entry) && 'id' in entry) {
        while (seen.has(entry.id)) entry.id = newItemId()
        seen.add(entry.id)
      }
    }
    return kept.length ? kept : undefined
  }
}

/** A line-per-entry list of short texts, e.g. address lines or the four padas of a slokam. */
export function lines({ max = 10, lineMax = 200 } = {}) {
  return list(text({ max: lineMax }), { max, label: 'lines' })
}

/**
 * An object with a fixed shape. A blank optional object is dropped; once anything in it is filled,
 * its required fields are enforced (e.g. a photo caption without a photo address is reported).
 */
export function object(shape, { required = false } = {}) {
  return (value, path, ctx) => {
    if (value !== undefined && value !== null && !isPlainObject(value)) {
      ctx.error(path, 'Has the wrong format.')
      return undefined
    }
    const input = value ?? {}
    if (!required && isBlank(input)) return undefined

    const clean = {}
    for (const [key, rule] of Object.entries(shape)) {
      const result = rule(input[key], [...path, key], ctx)
      if (result !== undefined) clean[key] = result
    }
    return Object.keys(clean).length ? clean : required ? clean : undefined
  }
}

/** Adds a check that needs the whole clean value, e.g. comparing two fields. Runs only if the rule produced a value. */
export function refine(rule, check) {
  return (value, path, ctx) => {
    const clean = rule(value, path, ctx)
    if (clean !== undefined) check(clean, path, ctx)
    return clean
  }
}

/** Runs a rule and returns the clean value with every problem found, each with a dotted field path. */
export function sanitize(rule, value) {
  const errors = []
  const ctx = { error: (path, message) => errors.push({ path: path.join('.'), message }) }
  const clean = rule(value, [], ctx)
  return { value: clean, errors }
}
