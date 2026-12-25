/**
 * Builds the WhatsApp message a guest sends to RSVP.
 * Pure function so the wording can be reviewed and tested in isolation.
 */
/**
 * @param {object} reply
 * @param {string} reply.occasion  "the wedding of Sai and Lakshmi", "the 1st Birthday of Aarav"
 */
export function buildRsvpMessage({ guestName, attending, guests = 1, note = '', occasion, dateLabel }) {
  const name = String(guestName ?? '').trim()
  const lines = ['Namaskaram 🙏']

  if (attending) {
    lines.push(`${name} will be happy to attend ${occasion} on ${dateLabel}.`)
    lines.push(`Number of guests: ${guests}`)
  } else {
    lines.push(`${name} regretfully cannot attend ${occasion} on ${dateLabel}, but sends warm wishes and blessings.`)
  }

  const message = String(note ?? '').trim()
  if (message) lines.push('', `Message: ${message}`)

  return lines.join('\n')
}

/** Returns an error message, or an empty string when the form is valid. */
export function validateRsvp({ guestName, guests, maxGuests }) {
  const name = String(guestName ?? '').trim()
  if (name.length < 2) return 'Please enter your name so the family knows who is coming.'
  if (!Number.isInteger(guests) || guests < 1 || guests > maxGuests) return `Please choose between 1 and ${maxGuests} guests.`
  return ''
}
