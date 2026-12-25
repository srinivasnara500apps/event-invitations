/**
 * The kinds of event an invitation can be for. Shared by the server, the admin panel and the guest
 * page, so a type means the same thing everywhere.
 *
 * Records saved before event types existed have no `eventType`: they are weddings.
 */
export const EVENT_TYPES = Object.freeze(['wedding', 'birthday', 'housewarming', 'temple', 'special'])
export const DEFAULT_EVENT_TYPE = 'wedding'

/**
 * label         shown in the admin panel
 * invitation    the kind of invitation, used in link previews: "Birthday Invitation"
 * occasion      the default name of the occasion when the team leaves it empty
 * connector     joins the occasion to the name in sentences: "the Brahmotsavam at Sri Venkateswara Temple"
 */
export const EVENT_TYPE_INFO = Object.freeze({
  wedding: { label: 'Wedding', invitation: 'Wedding Invitation', occasion: 'Wedding', connector: 'of' },
  birthday: { label: 'Birthday', invitation: 'Birthday Invitation', occasion: 'Birthday Celebration', connector: 'of' },
  housewarming: {
    label: 'Housewarming (Gruhapravesam)',
    invitation: 'Housewarming Invitation',
    occasion: 'Gruhapravesam',
    connector: 'of',
  },
  temple: { label: 'Temple event', invitation: 'Temple Invitation', occasion: 'Temple Utsavam', connector: 'at' },
  special: { label: 'Other special occasion', invitation: 'Invitation', occasion: 'Celebration', connector: 'of' },
})

export const EVENT_TYPE_OPTIONS = Object.freeze(EVENT_TYPES.map((value) => ({ value, label: EVENT_TYPE_INFO[value].label })))

export function isEventType(value) {
  return EVENT_TYPES.includes(value)
}

/** The event type of some invitation content; anything unknown or missing is a wedding. */
export function eventTypeOf(content) {
  return isEventType(content?.eventType) ? content.eventType : DEFAULT_EVENT_TYPE
}

function clean(value) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : ''
}

/**
 * Who the invitation is for, as names: the couple for a wedding, otherwise the host's line
 * (the birthday person, the family moving in, the temple, the honourees).
 * @returns {string[]}
 */
export function honoreeNames(content) {
  if (eventTypeOf(content) === 'wedding') {
    return [clean(content?.groom?.displayName), clean(content?.bride?.displayName)].filter(Boolean)
  }
  const name = clean(content?.host?.displayName)
  return name ? [name] : []
}

/** The names on one line: "Sai Krishna & Sri Lakshmi", "Aarav". */
export function honoreeLine(content) {
  return honoreeNames(content).join(' & ')
}

/** The name of the occasion: "Wedding", "1st Birthday", "Gruhapravesam", "Brahmotsavam 2027". */
export function occasionTitle(content) {
  const type = eventTypeOf(content)
  if (type === 'wedding') return EVENT_TYPE_INFO.wedding.occasion
  return clean(content?.host?.title) || EVENT_TYPE_INFO[type].occasion
}

/**
 * The occasion in a sentence, after "invited to" or "attend": "the wedding of Sai and Lakshmi",
 * "the 1st Birthday of Aarav", "the Brahmotsavam 2027 at Sri Venkateswara Temple".
 */
export function occasionPhrase(content) {
  const type = eventTypeOf(content)
  const names = honoreeNames(content).join(' and ')
  const title = type === 'wedding' ? 'wedding' : occasionTitle(content)
  return names ? `the ${title} ${EVENT_TYPE_INFO[type].connector} ${names}` : `the ${title}`
}

/** For a calendar entry: "Wedding of Sai & Lakshmi", "1st Birthday · Aarav". */
export function calendarTitle(content) {
  const names = honoreeLine(content)
  if (eventTypeOf(content) === 'wedding') return names ? `Wedding of ${names}` : 'Wedding'
  const title = occasionTitle(content)
  return names ? `${title} · ${names}` : title
}

/**
 * The link-preview title and description, unless the team wrote their own.
 * @param {object} content
 * @param {string} [dateLabel] "Friday, 26 February 2027", added to the description when given
 */
export function describeEvent(content, dateLabel = '') {
  const type = eventTypeOf(content)
  const info = EVENT_TYPE_INFO[type]
  const names = honoreeNames(content)

  let title
  if (type === 'wedding') {
    title = names.length === 2 ? `${names[0]} weds ${names[1]} · ${info.invitation}` : info.invitation
  } else {
    title = names.length ? `${occasionTitle(content)} · ${names[0]} · ${info.invitation}` : info.invitation
  }
  const complete = type === 'wedding' ? names.length === 2 : names.length > 0
  const subject = complete ? occasionPhrase(content) : `the ${type === 'wedding' ? 'wedding' : occasionTitle(content)}`
  const description = `You are warmly invited to ${subject}${dateLabel ? ` on ${dateLabel}` : ''}.`

  return {
    title: clean(content?.meta?.title) || title,
    description: clean(content?.meta?.description) || description,
  }
}

/**
 * Text a new invitation's link is made from: "sai-krishna-weds-sri-lakshmi", "aarav-1st-birthday",
 * "ravi-sita-gruhapravesam", "sri-venkateswara-temple-brahmotsavam".
 */
export function slugSource({ eventType, groomName = '', brideName = '', hostName = '', eventTitle = '' }) {
  const type = isEventType(eventType) ? eventType : DEFAULT_EVENT_TYPE
  if (type === 'wedding') {
    return groomName.trim() || brideName.trim() ? `${groomName.trim()} weds ${brideName.trim()}` : ''
  }
  if (!hostName.trim()) return ''
  return `${hostName.trim()} ${eventTitle.trim() || EVENT_TYPE_INFO[type].occasion}`
}
