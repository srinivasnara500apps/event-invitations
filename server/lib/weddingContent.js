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

export { isIsoDateTime }

/**
 * draft     being prepared by staff
 * review    shared with the client through the private preview link
 * published live at its public link
 * archived  hidden; kept for reference
 */
export const WEDDING_STATUSES = Object.freeze(['draft', 'review', 'published', 'archived'])

export const GALLERY_CATEGORIES = Object.freeze(['couple', 'bride', 'groom', 'prewedding', 'family'])
export const FUNCTION_ICONS = Object.freeze(['turmeric', 'henna', 'umbrella', 'kalash', 'diya'])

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
  { required: true },
)

/** Every field the invitation can show. Anything not listed here is dropped when saving. */
export const weddingContentRule = object(
  {
    locale: text({ max: 20, pattern: /^[a-z]{2,3}(?:-[A-Z]{2})?$/, patternMessage: 'Use a locale such as en-IN.' }),
    timeZone: timeZone(),
    timeZoneLabel: text({ max: 12 }),

    meta: object({
      title: short(),
      description: medium(),
      image: object({ src: link({ required: true, secure: true }), width: pixels(), height: pixels(), alt: medium() }),
    }),
    entrance: object({ welcomeTelugu: short(), heading: medium(), cta: short() }),
    blessings: object({ deityTelugu: short(), deity: short(), auspiciousTelugu: short(), auspicious: short() }),
    slokam: object({
      title: short(),
      telugu: lines({ max: 8 }),
      transliteration: lines({ max: 8 }),
      meaning: paragraph(800),
    }),
    invitation: object({ titleTelugu: short(), title: short(), intro: paragraph(800) }),

    groom: person,
    bride: person,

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
        category: oneOf(GALLERY_CATEGORIES, { fallback: 'couple' }),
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
  },
  { required: true },
)

/**
 * Cleans invitation content for storage and checks it.
 * @returns {{ content: object, errors: { path: string, message: string }[] }}
 */
export function sanitizeWeddingContent(input) {
  const { value: content, errors } = sanitize(weddingContentRule, input)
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
  return { ...record.content, slug: record.slug }
}

/**
 * Starting content for a new wedding: the traditional texts every invitation shares, ready to edit.
 * Couple-specific sections (functions, venue, photos, RSVP contacts) start empty and stay hidden until filled.
 */
export function createWeddingContent({ groomName, brideName, datetime, timeZone = 'Asia/Kolkata' }) {
  return {
    locale: 'en-IN',
    timeZone,
    timeZoneLabel: timeZone === 'Asia/Kolkata' ? 'IST' : '',
    entrance: {
      welcomeTelugu: 'శుభ స్వాగతం',
      heading: 'A Beautiful Celebration Awaits You',
      cta: 'Tap to Open the Invitation',
    },
    blessings: {
      deityTelugu: 'శ్రీ గణేశాయ నమః',
      deity: 'Sri Ganeshaya Namaha',
      auspiciousTelugu: 'శ్రీరస్తు  ॥  శుభమస్తు  ॥  అవిఘ్నమస్తు',
      auspicious: 'Srirastu · Subhamastu · Avighnamastu',
    },
    slokam: {
      title: 'Ganesha Prarthana',
      telugu: ['వక్రతుండ మహాకాయ', 'సూర్యకోటి సమప్రభ ।', 'నిర్విఘ్నం కురు మే దేవ', 'సర్వకార్యేషు సర్వదా ॥'],
      transliteration: ['Vakratunda Mahakaya', 'Suryakoti Samaprabha', 'Nirvighnam Kuru Me Deva', 'Sarvakaryeshu Sarvada'],
      meaning:
        'O Lord of the curved trunk and mighty form, radiant as a million suns, remove every obstacle from all our endeavours, always.',
    },
    invitation: {
      titleTelugu: 'శుభలేఖ',
      title: 'Wedding Invitation',
      intro:
        'With the blessings of the Almighty and the love of our elders, we joyfully request the honour of your presence at the auspicious wedding of',
    },
    groom: { prefix: 'Chi.', displayName: groomName, relation: 'Son of' },
    bride: { prefix: 'Chi. La. Sow.', displayName: brideName, relation: 'Daughter of' },
    muhurtham: {
      label: 'Sumuhurtham',
      labelTelugu: 'సుముహూర్తం',
      datetime,
      durationMinutes: 120,
      ritual: 'Jeelakarra Bellam & Mangalya Dharana',
      mantra: {
        telugu: ['మాంగల్యం తంతునానేన', 'మమ జీవన హేతునా ।', 'కంఠే బధ్నామి సుభగే', 'త్వం జీవ శరదాం శతమ్ ॥'],
        meaning:
          'With this sacred thread, the very reason of my life, I bind us together. O auspicious one, may you live a hundred autumns.',
      },
    },
    functions: [],
    gallery: [],
    familyMessage: {
      heading: 'With Love & Blessings',
      headingTelugu: 'ఆత్మీయ ఆహ్వానం',
      message:
        'Our families are joining together in joy. Your presence and blessings will make this sacred day complete, so please come, celebrate with us, and bless the couple as they begin their life together.',
      compliments: 'With best compliments from near & dear relatives and friends',
    },
    rsvp: {
      heading: 'Kindly RSVP',
      message: 'Let us know if you can join us, so we can welcome you and your family properly.',
      contacts: [],
    },
    closing: {
      telugu: 'సకుటుంబ సపరివార సమేతంగా విచ్చేసి వధూవరులను ఆశీర్వదించగలరు',
      translation: 'We request you to come with your family and bless the bride and groom.',
      signoff: 'Awaiting your gracious presence',
    },
    music: { src: '/audio/mangala-vadyam-placeholder.mp3', title: 'Mangala Vadyam', volume: 0.55 },
  }
}
