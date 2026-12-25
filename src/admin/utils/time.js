/**
 * Muhurtham times are stored as ISO strings with the venue's UTC offset ("2027-02-14T06:48:00+05:30").
 * Staff type the time as it reads on the venue's clock; these helpers convert between the two
 * using the wedding's time zone, whatever time zone the staff member's own computer is in.
 */

const formatters = new Map()

function partsFormatter(timeZone) {
  if (!formatters.has(timeZone)) {
    formatters.set(
      timeZone,
      new Intl.DateTimeFormat('en-US', {
        timeZone,
        hourCycle: 'h23',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
    )
  }
  return formatters.get(timeZone)
}

export function isValidTimeZone(timeZone) {
  if (typeof timeZone !== 'string' || !timeZone.trim()) return false
  try {
    new Intl.DateTimeFormat('en', { timeZone })
    return true
  } catch {
    return false
  }
}

/** The wall-clock fields of an instant in a time zone. */
function wallParts(epochMs, timeZone) {
  const parts = {}
  for (const { type, value } of partsFormatter(timeZone).formatToParts(new Date(epochMs))) parts[type] = value
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour) % 24,
    minute: Number(parts.minute),
    second: Number(parts.second),
  }
}

/** Minutes the time zone is ahead of UTC at that instant (330 for India). */
function offsetMinutes(epochMs, timeZone) {
  const p = wallParts(epochMs, timeZone)
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second)
  return Math.round((asUtc - Math.floor(epochMs / 1000) * 1000) / 60000)
}

const pad = (n) => String(n).padStart(2, '0')

function formatOffset(minutes) {
  const sign = minutes < 0 ? '-' : '+'
  const abs = Math.abs(minutes)
  return `${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`
}

/** "2027-02-14T06:48:00+05:30" -> "2027-02-14T06:48" on the venue's clock (for <input type="datetime-local">). */
export function isoToWallTime(iso, timeZone) {
  if (!iso || !isValidTimeZone(timeZone)) return ''
  const epoch = Date.parse(iso)
  if (Number.isNaN(epoch)) return ''
  const p = wallParts(epoch, timeZone)
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}`
}

/** "2027-02-14T06:48" on the venue's clock -> "2027-02-14T06:48:00+05:30". */
export function wallTimeToIso(wall, timeZone) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(wall ?? '')
  if (!match || !isValidTimeZone(timeZone)) return ''
  const [year, month, day, hour, minute] = match.slice(1).map(Number)
  const wallAsUtc = Date.UTC(year, month - 1, day, hour, minute)
  // The offset depends on the instant (daylight saving), so settle it in two passes.
  let offset = offsetMinutes(wallAsUtc, timeZone)
  offset = offsetMinutes(wallAsUtc - offset * 60000, timeZone)
  return `${match[1]}-${match[2]}-${match[3]}T${match[4]}:${match[5]}:00${formatOffset(offset)}`
}

/** Moves a stored time to another time zone keeping the same clock reading (06:48 stays 06:48). */
export function keepWallTime(iso, fromZone, toZone) {
  const wall = isoToWallTime(iso, fromZone)
  return wall ? wallTimeToIso(wall, toZone) : iso
}

/** "Sun, 14 Feb 2027, 6:48 am" in the wedding's time zone. */
export function formatWeddingDate(iso, timeZone) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: isValidTimeZone(timeZone) ? timeZone : 'Asia/Kolkata',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

/** "5 minutes ago", "yesterday", or a date for anything older than a week. */
export function formatRelative(value, now = Date.now()) {
  const time = new Date(value).getTime()
  if (Number.isNaN(time)) return ''
  const seconds = Math.round((time - now) / 1000)
  const abs = Math.abs(seconds)
  if (abs < 45) return 'just now'
  if (abs < 3600) return relative.format(Math.round(seconds / 60), 'minute')
  if (abs < 86400) return relative.format(Math.round(seconds / 3600), 'hour')
  if (abs < 7 * 86400) return relative.format(Math.round(seconds / 86400), 'day')
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(time))
}

/** Time zones offered in the editor; any other IANA name can still be typed. */
export const COMMON_TIME_ZONES = Object.freeze([
  { zone: 'Asia/Kolkata', label: 'India (IST)' },
  { zone: 'Asia/Dubai', label: 'UAE' },
  { zone: 'Asia/Qatar', label: 'Qatar' },
  { zone: 'Asia/Riyadh', label: 'Saudi Arabia' },
  { zone: 'Asia/Kuwait', label: 'Kuwait' },
  { zone: 'Asia/Muscat', label: 'Oman' },
  { zone: 'Asia/Singapore', label: 'Singapore' },
  { zone: 'Asia/Kuala_Lumpur', label: 'Malaysia' },
  { zone: 'Europe/London', label: 'United Kingdom' },
  { zone: 'Europe/Berlin', label: 'Germany' },
  { zone: 'America/New_York', label: 'US Eastern' },
  { zone: 'America/Chicago', label: 'US Central' },
  { zone: 'America/Denver', label: 'US Mountain' },
  { zone: 'America/Los_Angeles', label: 'US Pacific' },
  { zone: 'America/Toronto', label: 'Canada Eastern' },
  { zone: 'Australia/Sydney', label: 'Australia (Sydney)' },
  { zone: 'Australia/Melbourne', label: 'Australia (Melbourne)' },
  { zone: 'Pacific/Auckland', label: 'New Zealand' },
])

/**
 * A point in a song or video as staff type it: "75", "1:15" or "1:15.5" (minutes and seconds), or
 * "1:02:03". Returns seconds, null when empty, or NaN when it cannot be read.
 */
export function parseDuration(text) {
  const value = String(text ?? '').trim()
  if (!value) return null
  const match = /^(?:(\d+):)?(?:(\d+):)?(\d+(?:\.\d+)?)$/.exec(value)
  if (!match) return Number.NaN
  const [, first, second, last] = match
  const hours = second === undefined ? 0 : Number(first)
  const minutes = second === undefined ? Number(first ?? 0) : Number(second)
  const seconds = Number(last)
  if ((first !== undefined && seconds >= 60) || (second !== undefined && minutes >= 60)) return Number.NaN
  return hours * 3600 + minutes * 60 + seconds
}

/** 75 -> "1:15", 75.5 -> "1:15.5", 3723 -> "1:02:03"; "" for null. */
export function formatDuration(totalSeconds) {
  if (totalSeconds === null || totalSeconds === undefined || !Number.isFinite(totalSeconds) || totalSeconds < 0) return ''
  const tenths = Math.round(totalSeconds * 10)
  const whole = Math.floor(tenths / 10)
  const fraction = tenths % 10 ? `.${tenths % 10}` : ''
  const hours = Math.floor(whole / 3600)
  const minutes = Math.floor((whole % 3600) / 60)
  const seconds = `${pad(whole % 60)}${fraction}`
  return hours ? `${hours}:${pad(minutes)}:${seconds}` : `${minutes}:${seconds}`
}

