import {
  boolean,
  email,
  isIsoDateTime,
  isoDateTime,
  itemId,
  lines,
  link,
  list,
  number,
  object,
  oneOf,
  phone,
  refine,
  sanitize,
  text,
} from './schema.js'
import { DEFAULT_EVENT_TYPE, EVENT_TYPES, eventTypeOf } from './eventTypes.js'

export { isIsoDateTime }

/**
 * draft     being prepared by staff
 * review    shared with the client through the private preview link
 * published live at its public link
 * archived  hidden; kept for reference
 */
export const WEDDING_STATUSES = Object.freeze(['draft', 'review', 'published', 'archived'])

/** `event` ("Highlights") suits every type; the others are for weddings only. */
export const GALLERY_CATEGORIES = Object.freeze(['couple', 'bride', 'groom', 'prewedding', 'family', 'event'])
const WEDDING_ONLY_CATEGORIES = new Set(['couple', 'bride', 'groom', 'prewedding'])
export const FUNCTION_ICONS = Object.freeze(['turmeric', 'henna', 'umbrella', 'kalash', 'diya', 'cake', 'gift', 'bell', 'home'])

const short = (options) => text({ max: 120, ...options })
const medium = (options) => text({ max: 300, ...options })
const paragraph = (max, options) => text({ max, multiline: true, ...options })
const pixels = () => number({ integer: true, min: 1, max: 20000 })

function timeZone() {
  const base = text({ max: 64 })
  return (value, path, ctx) => {
    const clean = base(value, path, ctx)
    if (clean === undefined) return undefined
    try {
      // Validate only: resolvedOptions() would rename e.g. Asia/Kolkata to the legacy Asia/Calcutta.
      new Intl.DateTimeFormat('en', { timeZone: clean })
      return clean
    } catch {
      ctx.error(path, 'Unknown time zone. Use a name such as Asia/Kolkata.')
      return undefined
    }
  }
}

const person = object(
  {
    prefix: short(),
    displayName: text({ max: 60, required: true }),
    fullName: short(),
    nameTelugu: short(),
    qualification: short(),
    profession: medium(),
    relation: short(),
    parents: object({ father: short(), mother: short() }),
    grandparents: medium(),
    hometown: short(),
    photo: object({ src: link({ required: true, secure: true }), alt: medium() }),
  },
)

/**
 * Who a non-wedding invitation is for: the birthday person, the family moving in, the temple,
 * or the honourees of another occasion, with the occasion's name.
 */
const host = object({
  title: short(),
  titleTelugu: short(),
  prefix: short(),
  displayName: text({ max: 80, required: true }),
  nameTelugu: short(),
  tagline: medium(),
  relation: short(),
  family: medium(),
  about: paragraph(800),
  photo: object({ src: link({ required: true, secure: true }), alt: medium() }),
})

const REQUIRED = 'This field is required.'

/** Every field the invitation can show. Anything not listed here is dropped when saving. */
const contentShape = {
  eventType: oneOf(EVENT_TYPES, { fallback: DEFAULT_EVENT_TYPE }),
  locale: text({ max: 20, pattern: /^[a-z]{2,3}(?:-[A-Z]{2})?$/, patternMessage: 'Use a locale such as en-IN.' }),
  timeZone: timeZone(),
  timeZoneLabel: text({ max: 12 }),

  meta: object({
    title: short(),
    description: medium(),
    image: object({ src: link({ required: true, secure: true }), width: pixels(), height: pixels(), alt: medium() }),
  }),
  entrance: object({ welcomeTelugu: short(), heading: medium(), cta: short() }),
  blessings: object({
    deityTelugu: short(),
    deity: short(),
    auspiciousTelugu: short(),
    auspicious: short(),
    /** Shown in place of the Lord Ganesha drawing (or the occasion's emblem): a deity, a family deity. */
    image: object({ src: link({ required: true, secure: true }), alt: medium() }),
  }),
  slokam: object({
    title: short(),
    telugu: lines({ max: 8 }),
    transliteration: lines({ max: 8 }),
    meaning: paragraph(800),
  }),
  invitation: object({ titleTelugu: short(), title: short(), intro: paragraph(800) }),

  // A wedding has a groom and a bride; every other type has a host.
  groom: person,
  bride: person,
  host,

  muhurtham: object(
    {
      label: short(),
      labelTelugu: short(),
      datetime: isoDateTime({ required: true }),
      durationMinutes: number({ integer: true, min: 5, max: 1440 }),
      lagnam: short(),
      samvatsaram: short(),
      ritual: medium(),
      note: paragraph(600),
      mantra: object({ telugu: lines({ max: 8 }), meaning: paragraph(600) }),
    },
    { required: true },
  ),

  functions: list(
    refine(
      object({
        id: itemId(),
        name: short({ required: true }),
        nameTelugu: short(),
        icon: oneOf(FUNCTION_ICONS),
        highlight: boolean(),
        start: isoDateTime({ required: true }),
        end: isoDateTime(),
        venue: medium(),
        description: paragraph(800),
        dressCode: short(),
      }),
      (fn, path, ctx) => {
        if (fn.end && Date.parse(fn.end) < Date.parse(fn.start)) {
          ctx.error([...path, 'end'], 'The end must be after the start.')
        }
      },
    ),
    { max: 20, label: 'functions' },
  ),

  venue: object({
    name: medium({ required: true }),
    addressLines: lines({ max: 4 }),
    landmark: medium(),
    coordinates: object({
      lat: number({ min: -90, max: 90, required: true }),
      lng: number({ min: -180, max: 180, required: true }),
    }),
    showMapPreview: boolean(),
    mapsUrl: link(),
    directionsUrl: link(),
    // Shown in an iframe on the invitation, so only Google Maps embeds are accepted.
    mapEmbedUrl: link({ hosts: ['google.com'], secure: true }),
    notes: lines({ max: 6, lineMax: 300 }),
  }),

  gallery: list(
    object({
      id: itemId(),
      // Filled in by sanitizeWeddingContent when empty, as the default depends on the event type.
      category: oneOf(GALLERY_CATEGORIES),
      src: link({ required: true, secure: true }),
      thumb: link({ secure: true }),
      alt: medium(),
      caption: medium(),
      width: pixels(),
      height: pixels(),
    }),
    { max: 60, label: 'photos' },
  ),

  familyMessage: object({
    heading: short(),
    headingTelugu: short(),
    message: paragraph(1500),
    hosts: list(object({ side: short(), names: lines({ max: 6, lineMax: 120 }), place: short() }), {
      max: 6,
      label: 'host families',
    }),
    compliments: medium(),
  }),

  rsvp: object({
    heading: short(),
    message: paragraph(800),
    deadline: isoDateTime(),
    contacts: list(
      object({ id: itemId(), label: short({ required: true }), name: short(), whatsapp: phone({ required: true }) }),
      { max: 6, label: 'RSVP contacts' },
    ),
  }),

  closing: object({ telugu: paragraph(500), translation: paragraph(500), signoff: short(), hashtag: text({ max: 60 }) }),

  music: object({ src: link({ required: true, secure: true }), title: short(), volume: number({ min: 0, max: 1 }) }),
}

/** Top-level fields in page order, so problems are listed (and the first one focused) in that order. */
const FIELD_ORDER = Object.keys(contentShape)

export const weddingContentRule = refine(
  object(contentShape, { required: true }),
  (content, path, ctx) => {
    // Names already reported inside a half-filled person or host are not reported twice, and an
    // unknown event type (already reported) has no names to check.
    if (!content.eventType) return
    if (content.eventType === 'wedding') {
      for (const who of ['groom', 'bride']) {
        if (!content[who]) ctx.error([...path, who, 'displayName'], REQUIRED)
      }
    } else if (!content.host) {
      ctx.error([...path, 'host', 'displayName'], REQUIRED)
    }
  },
)

/**
 * Cleans invitation content for storage and checks it.
 * @returns {{ content: object, errors: { path: string, message: string }[] }}
 */
export function sanitizeWeddingContent(input) {
  const { value: content, errors } = sanitize(weddingContentRule, input)
  // The names are checked last (they depend on the event type); list them where they appear on the page.
  const position = (error) => FIELD_ORDER.indexOf(error.path.split('.')[0])
  errors.sort((a, b) => position(a) - position(b))
  if (content?.gallery) {
    const wedding = content.eventType === 'wedding'
    content.gallery = content.gallery.map((photo) => {
      if (wedding) return photo.category ? photo : { ...photo, category: 'couple' }
      // "Bride" or "Couple" tabs make no sense on a birthday, so those photos become highlights.
      return photo.category && !WEDDING_ONLY_CATEGORIES.has(photo.category) ? photo : { ...photo, category: 'event' }
    })
  }
  return { content: content ?? {}, errors }
}

/** Internal details kept on the record, outside `content`, and never shown to guests. */
const recordDetailsRule = object({
  client: object({ name: short(), phone: phone(), email: email() }),
  notes: paragraph(4000),
})

export function sanitizeRecordDetails(input) {
  const { value, errors } = sanitize(recordDetailsRule, input)
  return { details: { client: value?.client ?? {}, notes: value?.notes ?? '' }, errors }
}

/**
 * The shape guests receive: the invitation content plus its slug.
 * Only `content` is exposed, so record-level fields (status, client details, internal notes,
 * the preview token) can never leak to the public by accident.
 */
export function toPublicWedding(record) {
  if (!record || record.content === null || typeof record.content !== 'object') return null
  const content = { ...record.content }
  // Names kept from before the event type was changed are not sent to guests.
  if (eventTypeOf(content) === 'wedding') {
    delete content.host
  } else {
    delete content.groom
    delete content.bride
  }
  return { ...content, slug: record.slug }
}

// Starting texts for new invitations live in their own module, so the admin panel can use them too.
export { createEventContent, createWeddingContent } from './startingTexts.js'
