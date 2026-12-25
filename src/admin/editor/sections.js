import { EVENT_TYPE_INFO } from '../../../server/lib/eventTypes.js'

export { EVENT_TYPE_OPTIONS } from '../../../server/lib/eventTypes.js'

/**
 * The editor's sections, in page order. `prefixes` are the field paths each one holds, used to show
 * how many problems a section has after a save is refused.
 */
export const EDITOR_SECTIONS = Object.freeze([
  { id: 'sec-status', title: 'Status & sharing', prefixes: [] },
  { id: 'sec-client', title: 'Type, link & client', prefixes: ['content.eventType', 'slug', 'client', 'notes'] },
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

/**
 * How the admin panel names things for each event type: the people section, the main date, and
 * examples in hints. `hostLabel` and `titleLabel` name the host's name and the occasion's name.
 */
export const EVENT_TYPE_COPY = Object.freeze({
  wedding: { section: 'Couple', date: 'Muhurtham', functions: 'e.g. Pellikuthuru, Sangeet, Reception' },
  birthday: {
    section: 'Birthday person',
    date: 'Date & time',
    hostLabel: "Birthday person's name",
    hostHint: 'e.g. Aarav',
    titleLabel: 'Occasion',
    titleHint: 'e.g. 1st Birthday. Empty uses “Birthday Celebration”.',
    relationHint: 'e.g. Son of',
    familyHint: 'e.g. Ravi & Sita Kumar',
    functions: 'e.g. Cake cutting, Lunch, Games',
  },
  housewarming: {
    section: 'Hosts',
    date: 'Muhurtham',
    hostLabel: "Hosts' names",
    hostHint: 'e.g. Ravi & Sita Kumar',
    titleLabel: 'Occasion',
    titleHint: 'e.g. Gruhapravesam. Empty uses “Gruhapravesam”.',
    relationHint: 'e.g. Hosted by',
    familyHint: 'e.g. Sri Ramachandra Rao & family',
    functions: 'e.g. Ganapathi Pooja, Satyanarayana Vratham, Lunch',
  },
  temple: {
    section: 'Temple & event',
    date: 'Date & time',
    hostLabel: 'Temple name',
    hostHint: 'e.g. Sri Venkateswara Swamy Temple',
    titleLabel: 'Event name',
    titleHint: 'e.g. Brahmotsavam 2027',
    relationHint: 'e.g. Organised by',
    familyHint: 'e.g. Temple committee & devotees',
    functions: 'e.g. Abhishekam, Kalyanotsavam, Rathotsavam',
  },
  special: {
    section: 'Hosts & occasion',
    date: 'Date & time',
    hostLabel: "Hosts' or honourees' names",
    hostHint: 'e.g. Sri Rama Rao & Smt. Lakshmi',
    titleLabel: 'Occasion',
    titleHint: 'e.g. Shashtipoorthi, Naming ceremony, Anniversary',
    relationHint: 'e.g. Hosted by',
    familyHint: 'e.g. Children & grandchildren',
    functions: 'e.g. Pooja, Lunch, Cultural programme',
  },
})

/** The section list for one event type: a host section instead of the couple, "Date & time" for most. */
export function editorSections(eventType) {
  const copy = EVENT_TYPE_COPY[eventType] ?? EVENT_TYPE_COPY.wedding
  return EDITOR_SECTIONS.map((section) => {
    if (section.id === 'sec-couple' && eventType !== 'wedding' && EVENT_TYPE_INFO[eventType]) {
      return { id: 'sec-host', title: copy.section, prefixes: ['content.host'] }
    }
    if (section.id === 'sec-muhurtham') return { ...section, title: copy.date }
    return section
  })
}

export const FUNCTION_ICON_OPTIONS = Object.freeze([
  { value: 'turmeric', label: 'Turmeric · haldi, mangala snanam' },
  { value: 'henna', label: 'Henna · gorintaku, sangeet' },
  { value: 'umbrella', label: 'Umbrella · Kasi yatra' },
  { value: 'kalash', label: 'Kalash · muhurtham' },
  { value: 'diya', label: 'Diya · reception, evening events' },
  { value: 'cake', label: 'Cake · birthday, cake cutting' },
  { value: 'gift', label: 'Gift · return gifts, games' },
  { value: 'bell', label: 'Bell · pooja, temple sevas' },
  { value: 'home', label: 'Home · gruhapravesam' },
])

export const GALLERY_CATEGORY_OPTIONS = Object.freeze([
  { value: 'couple', label: 'Couple' },
  { value: 'bride', label: 'Bride' },
  { value: 'groom', label: 'Groom' },
  { value: 'prewedding', label: 'Pre-wedding' },
  { value: 'family', label: 'Family' },
  { value: 'event', label: 'Highlights' },
])

/** Photo categories that make sense for other events (the server files the rest under highlights). */
export const EVENT_GALLERY_CATEGORY_OPTIONS = Object.freeze(
  GALLERY_CATEGORY_OPTIONS.filter((option) => ['event', 'family'].includes(option.value)),
)
