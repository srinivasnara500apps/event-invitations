/**
 * The editor's sections, in page order. `prefixes` are the field paths each one holds, used to show
 * how many problems a section has after a save is refused.
 */
export const EDITOR_SECTIONS = Object.freeze([
  { id: 'sec-status', title: 'Status & sharing', prefixes: [] },
  { id: 'sec-client', title: 'Link & client', prefixes: ['slug', 'client', 'notes'] },
  { id: 'sec-couple', title: 'Couple', prefixes: ['content.groom', 'content.bride'] },
  {
    id: 'sec-muhurtham',
    title: 'Muhurtham',
    prefixes: ['content.muhurtham', 'content.timeZone', 'content.timeZoneLabel'],
  },
  { id: 'sec-functions', title: 'Functions', prefixes: ['content.functions'] },
  { id: 'sec-venue', title: 'Venue', prefixes: ['content.venue'] },
  { id: 'sec-gallery', title: 'Photos', prefixes: ['content.gallery'] },
  { id: 'sec-family', title: 'Family message', prefixes: ['content.familyMessage'] },
  { id: 'sec-rsvp', title: 'RSVP', prefixes: ['content.rsvp'] },
  {
    id: 'sec-opening',
    title: 'Opening & blessings',
    prefixes: ['content.entrance', 'content.blessings', 'content.slokam', 'content.invitation'],
  },
  { id: 'sec-closing', title: 'Closing & music', prefixes: ['content.closing', 'content.music'] },
  { id: 'sec-share-card', title: 'Link preview', prefixes: ['content.meta', 'content.locale'] },
])

export const FUNCTION_ICON_OPTIONS = Object.freeze([
  { value: 'turmeric', label: 'Turmeric · haldi, mangala snanam' },
  { value: 'henna', label: 'Henna · gorintaku, sangeet' },
  { value: 'umbrella', label: 'Umbrella · Kasi yatra' },
  { value: 'kalash', label: 'Kalash · muhurtham' },
  { value: 'diya', label: 'Diya · reception, evening events' },
])

export const GALLERY_CATEGORY_OPTIONS = Object.freeze([
  { value: 'couple', label: 'Couple' },
  { value: 'bride', label: 'Bride' },
  { value: 'groom', label: 'Groom' },
  { value: 'prewedding', label: 'Pre-wedding' },
  { value: 'family', label: 'Family' },
])
