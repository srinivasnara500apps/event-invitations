import { addMinutes, toUtcCompact } from './date'

/** Keeps only digits, which is the format wa.me expects (country code included, no "+"). */
export function normalizePhone(phone) {
  return String(phone ?? '').replace(/\D/g, '')
}

/** https://wa.me/<number>?text=<message>; without a number WhatsApp lets the user pick a chat. */
export function buildWhatsAppUrl({ phone, message = '' } = {}) {
  const number = normalizePhone(phone)
  const base = number ? `https://wa.me/${number}` : 'https://wa.me/'
  return message ? `${base}?text=${encodeURIComponent(message)}` : base
}

function venueQuery(venue) {
  return [venue?.name, ...(venue?.addressLines ?? [])].filter(Boolean).join(', ')
}

/** Opens Google Maps navigation to the venue (official Maps URLs format, no API key needed). */
export function buildDirectionsUrl(venue) {
  if (venue?.directionsUrl) return venue.directionsUrl
  const coords = venue?.coordinates
  const destination = coords ? `${coords.lat},${coords.lng}` : venueQuery(venue)
  if (!destination) return ''
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`
}

/** Opens the venue as a place in Google Maps. */
export function buildMapSearchUrl(venue) {
  if (venue?.mapsUrl) return venue.mapsUrl
  const coords = venue?.coordinates
  const query = coords ? `${coords.lat},${coords.lng}` : venueQuery(venue)
  if (!query) return ''
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
}

/** Keyless embeddable map preview for the venue card. */
export function buildMapEmbedUrl(venue) {
  if (venue?.mapEmbedUrl) return venue.mapEmbedUrl
  const coords = venue?.coordinates
  const query = coords ? `${coords.lat},${coords.lng}` : venueQuery(venue)
  if (!query) return ''
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=15&output=embed`
}

/** Google Calendar "add event" link; works on every platform without downloads. */
export function buildGoogleCalendarUrl({ title, start, end, durationMinutes = 120, details = '', location = '' }) {
  const startUtc = toUtcCompact(start)
  const endUtc = toUtcCompact(end ?? addMinutes(start, durationMinutes))
  if (!startUtc || !endUtc) return ''
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${startUtc}/${endUtc}`,
    details,
    location,
  })
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

/**
 * Opens an external link in a new tab, falling back to same-tab navigation if the
 * in-app browser blocks pop-ups (common inside WhatsApp / Instagram webviews).
 */
export function openExternal(url) {
  if (!url) return
  const win = window.open(url, '_blank')
  if (win) {
    win.opener = null
  } else {
    window.location.assign(url)
  }
}
