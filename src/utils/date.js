/**
 * Date helpers. All wedding times are rendered in the wedding's own time zone,
 * so a relative opening the invitation abroad still sees the muhurtham in IST.
 */

export function toDate(value) {
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function partsToObject(parts) {
  return parts.reduce((acc, part) => {
    if (part.type !== 'literal') acc[part.type] = part.value
    return acc
  }, {})
}

/**
 * Splits a date into display-friendly pieces in the given time zone.
 * @returns {{ weekday: string, day: string, month: string, monthShort: string, year: string, time: string } | null}
 */
export function getDateParts(value, { timeZone, locale = 'en-IN' } = {}) {
  const date = toDate(value)
  if (!date) return null

  const dateParts = partsToObject(
    new Intl.DateTimeFormat(locale, {
      timeZone,
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).formatToParts(date),
  )
  const monthShort = new Intl.DateTimeFormat(locale, { timeZone, month: 'short' }).format(date)

  return {
    weekday: dateParts.weekday,
    day: dateParts.day,
    month: dateParts.month,
    monthShort,
    year: dateParts.year,
    time: formatTime(date, { timeZone, locale }),
  }
}

/** "10:42 AM", with the day period upper-cased consistently across locales. */
export function formatTime(value, { timeZone, locale = 'en-IN' } = {}) {
  const date = toDate(value)
  if (!date) return ''
  const parts = new Intl.DateTimeFormat(locale, {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(date)

  return parts
    .map((part) => (part.type === 'dayPeriod' ? part.value.toUpperCase().replace(/\./g, '') : part.value))
    .join('')
    .replace(/\s+/g, ' ')
    .trim()
}

/** "Friday, 26 February 2027" */
export function formatLongDate(value, { timeZone, locale = 'en-IN' } = {}) {
  const parts = getDateParts(value, { timeZone, locale })
  if (!parts) return ''
  return `${parts.weekday}, ${parts.day} ${parts.month} ${parts.year}`
}

/** "Wed, 24 Feb" */
export function formatShortDate(value, { timeZone, locale = 'en-IN' } = {}) {
  const date = toDate(value)
  if (!date) return ''
  const p = partsToObject(
    new Intl.DateTimeFormat(locale, { timeZone, weekday: 'short', day: 'numeric', month: 'short' }).formatToParts(date),
  )
  return `${p.weekday}, ${p.day} ${p.month}`
}

/** Compact UTC timestamp used by calendar links: 20270226T051200Z */
export function toUtcCompact(value) {
  const date = toDate(value)
  if (!date) return ''
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

export function addMinutes(value, minutes) {
  const date = toDate(value)
  return date ? new Date(date.getTime() + minutes * 60_000) : null
}
