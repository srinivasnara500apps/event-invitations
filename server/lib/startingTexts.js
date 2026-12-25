import { DEFAULT_EVENT_TYPE, EVENT_TYPES } from './eventTypes.js'

/**
 * The texts each type of invitation starts with (shared by the server, which creates invitations,
 * and the admin panel, which can reapply them after the event type is changed). No Node-only imports.
 */

const GANESHA_BLESSINGS = Object.freeze({
  deityTelugu: 'శ్రీ గణేశాయ నమః',
  deity: 'Sri Ganeshaya Namaha',
  auspiciousTelugu: 'శ్రీరస్తు  ॥  శుభమస్తు  ॥  అవిఘ్నమస్తు',
  auspicious: 'Srirastu · Subhamastu · Avighnamastu',
})

const GANESHA_SLOKAM = Object.freeze({
  title: 'Ganesha Prarthana',
  telugu: ['వక్రతుండ మహాకాయ', 'సూర్యకోటి సమప్రభ ।', 'నిర్విఘ్నం కురు మే దేవ', 'సర్వకార్యేషు సర్వదా ॥'],
  transliteration: ['Vakratunda Mahakaya', 'Suryakoti Samaprabha', 'Nirvighnam Kuru Me Deva', 'Sarvakaryeshu Sarvada'],
  meaning:
    'O Lord of the curved trunk and mighty form, radiant as a million suns, remove every obstacle from all our endeavours, always.',
})

const PLACEHOLDER_MUSIC = '/audio/mangala-vadyam-placeholder.mp3'
const CTA = 'Tap to Open the Invitation'

/**
 * The texts each type of invitation starts with, ready to edit. Birthdays and other occasions start
 * without the Ganesha blessing (the team can add it); weddings, housewarmings and temple events have it.
 */
const STARTING_TEXTS = {
  wedding: ({ groomName, brideName }) => ({
    entrance: { welcomeTelugu: 'శుభ స్వాగతం', heading: 'A Beautiful Celebration Awaits You', cta: CTA },
    blessings: { ...GANESHA_BLESSINGS },
    slokam: structuredClone(GANESHA_SLOKAM),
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
      durationMinutes: 120,
      ritual: 'Jeelakarra Bellam & Mangalya Dharana',
      mantra: {
        telugu: ['మాంగల్యం తంతునానేన', 'మమ జీవన హేతునా ।', 'కంఠే బధ్నామి సుభగే', 'త్వం జీవ శరదాం శతమ్ ॥'],
        meaning:
          'With this sacred thread, the very reason of my life, I bind us together. O auspicious one, may you live a hundred autumns.',
      },
    },
    familyMessage: {
      heading: 'With Love & Blessings',
      headingTelugu: 'ఆత్మీయ ఆహ్వానం',
      message:
        'Our families are joining together in joy. Your presence and blessings will make this sacred day complete, so please come, celebrate with us, and bless the couple as they begin their life together.',
      compliments: 'With best compliments from near & dear relatives and friends',
    },
    rsvp: { heading: 'Kindly RSVP', message: 'Let us know if you can join us, so we can welcome you and your family properly.' },
    closing: {
      telugu: 'సకుటుంబ సపరివార సమేతంగా విచ్చేసి వధూవరులను ఆశీర్వదించగలరు',
      translation: 'We request you to come with your family and bless the bride and groom.',
      signoff: 'Awaiting your gracious presence',
    },
    music: { src: PLACEHOLDER_MUSIC, title: 'Mangala Vadyam', volume: 0.55 },
  }),

  birthday: ({ hostName, eventTitle }) => ({
    entrance: { welcomeTelugu: 'స్వాగతం', heading: 'A Joyful Celebration Awaits You', cta: CTA },
    invitation: {
      titleTelugu: 'పుట్టినరోజు వేడుక',
      title: 'Birthday Invitation',
      intro: 'With joy in our hearts, we invite you and your family to celebrate with us',
    },
    host: { title: eventTitle || 'Birthday Celebration', displayName: hostName },
    muhurtham: { label: 'The Celebration', labelTelugu: 'వేడుక', durationMinutes: 180 },
    familyMessage: {
      heading: 'With Love',
      headingTelugu: 'ఆత్మీయ ఆహ్వానం',
      message: 'Birthdays are sweeter with the people we love. Please come, bring your blessings and wishes, and make the day special.',
      compliments: 'With love from family and friends',
    },
    rsvp: { heading: 'Kindly RSVP', message: 'Let us know if you can join us, so we can plan the celebration.' },
    closing: {
      telugu: 'సకుటుంబ సమేతంగా విచ్చేసి మా ఆనందంలో పాలుపంచుకోగలరు',
      translation: 'Please come with your family and share in our joy.',
      signoff: 'With love',
    },
    music: { src: PLACEHOLDER_MUSIC, title: 'Celebration music', volume: 0.5 },
  }),

  housewarming: ({ hostName, eventTitle }) => ({
    entrance: { welcomeTelugu: 'శుభ స్వాగతం', heading: 'Our New Home Awaits Your Blessings', cta: CTA },
    blessings: { ...GANESHA_BLESSINGS },
    slokam: structuredClone(GANESHA_SLOKAM),
    invitation: {
      titleTelugu: 'గృహప్రవేశ ఆహ్వానం',
      title: 'Housewarming Invitation',
      intro:
        'With the blessings of the Almighty and our elders, we are stepping into our new home. We warmly invite you and your family to bless our new home with your presence.',
    },
    host: { title: eventTitle || 'Gruhapravesam', titleTelugu: 'గృహప్రవేశం', displayName: hostName, relation: 'Hosted by' },
    muhurtham: {
      label: 'Gruhapravesam Muhurtham',
      labelTelugu: 'గృహప్రవేశ ముహూర్తం',
      durationMinutes: 120,
      ritual: 'Ganapathi Pooja & Gruhapravesam',
    },
    familyMessage: {
      heading: 'With Love & Blessings',
      headingTelugu: 'ఆత్మీయ ఆహ్వానం',
      message:
        'A house becomes a home when the people we cherish walk through its doors. Please come with your family, bless our new home and share a meal with us.',
      compliments: 'With best compliments from near & dear relatives and friends',
    },
    rsvp: { heading: 'Kindly RSVP', message: 'Let us know if you can join us, so we can welcome you and your family properly.' },
    closing: {
      telugu: 'సకుటుంబ సపరివార సమేతంగా విచ్చేసి మా నూతన గృహాన్ని ఆశీర్వదించగలరు',
      translation: 'We request you to come with your family and bless our new home.',
      signoff: 'Awaiting your gracious presence',
    },
    music: { src: PLACEHOLDER_MUSIC, title: 'Mangala Vadyam', volume: 0.55 },
  }),

  temple: ({ hostName, eventTitle }) => ({
    entrance: { welcomeTelugu: 'శుభ స్వాగతం', heading: 'You Are Invited to a Sacred Celebration', cta: CTA },
    blessings: { ...GANESHA_BLESSINGS },
    slokam: structuredClone(GANESHA_SLOKAM),
    invitation: {
      titleTelugu: 'ఆహ్వాన పత్రిక',
      title: 'Invitation',
      intro: 'By the grace of the Almighty, we humbly invite you and your family to take part in the sacred celebrations of',
    },
    host: { title: eventTitle || 'Temple Utsavam', displayName: hostName, relation: 'Organised by' },
    muhurtham: { label: 'Utsavam', labelTelugu: 'ఉత్సవం', durationMinutes: 180 },
    familyMessage: {
      heading: 'All Devotees Are Welcome',
      headingTelugu: 'భక్తులకు ఆహ్వానం',
      message: 'Devotees are requested to take part in the celebrations, receive theertha prasadam and be blessed.',
      compliments: 'With the compliments of the temple committee',
    },
    rsvp: { heading: 'Contact Us', message: 'For details or to offer seva, reach the organisers on WhatsApp.' },
    closing: {
      telugu: 'భక్తులందరూ సకుటుంబ సమేతంగా విచ్చేసి భగవంతుని కృపకు పాత్రులు కాగలరు',
      translation: 'All devotees are invited to come with their families and receive the blessings of the Lord.',
      signoff: 'With devotion',
    },
    music: { src: PLACEHOLDER_MUSIC, title: 'Mangala Vadyam', volume: 0.5 },
  }),

  special: ({ hostName, eventTitle }) => ({
    entrance: { welcomeTelugu: 'శుభ స్వాగతం', heading: 'A Special Celebration Awaits You', cta: CTA },
    invitation: {
      titleTelugu: 'ఆహ్వానం',
      title: 'Invitation',
      intro: 'With great joy, we invite you and your family to celebrate with us',
    },
    host: { title: eventTitle || 'Celebration', displayName: hostName },
    muhurtham: { label: 'The Celebration', labelTelugu: 'వేడుక', durationMinutes: 180 },
    familyMessage: {
      heading: 'With Love & Regards',
      headingTelugu: 'ఆత్మీయ ఆహ్వానం',
      message: 'This day means a great deal to us, and it will not be complete without you. Please come and celebrate with us.',
      compliments: 'With best compliments from near & dear relatives and friends',
    },
    rsvp: { heading: 'Kindly RSVP', message: 'Let us know if you can join us, so we can welcome you and your family properly.' },
    closing: {
      telugu: 'సకుటుంబ సమేతంగా విచ్చేసి మా ఆనందంలో పాలుపంచుకోగలరు',
      translation: 'Please come with your family and share in our joy.',
      signoff: 'With warm regards',
    },
    music: { src: PLACEHOLDER_MUSIC, title: 'Celebration music', volume: 0.5 },
  }),
}

/**
 * Starting content for a new invitation of any type: texts suited to the occasion, ready to edit.
 * Event-specific sections (functions, venue, photos, RSVP contacts) start empty and stay hidden until filled.
 *
 * @param {object} input
 * @param {string} [input.eventType]  one of EVENT_TYPES (default: wedding)
 * @param {string} [input.groomName]  weddings
 * @param {string} [input.brideName]  weddings
 * @param {string} [input.hostName]   every other type: the birthday person, the hosts, the temple
 * @param {string} [input.eventTitle] every other type: e.g. "1st Birthday", "Brahmotsavam 2027"
 * @param {string} input.datetime     the main event, ISO 8601 with offset
 * @param {string} [input.timeZone]
 */
export function createEventContent({ eventType = DEFAULT_EVENT_TYPE, datetime, timeZone = 'Asia/Kolkata', ...names }) {
  const type = EVENT_TYPES.includes(eventType) ? eventType : DEFAULT_EVENT_TYPE
  const texts = STARTING_TEXTS[type](names)
  return {
    eventType: type,
    locale: 'en-IN',
    timeZone,
    timeZoneLabel: timeZone === 'Asia/Kolkata' ? 'IST' : '',
    ...texts,
    muhurtham: { ...texts.muhurtham, datetime },
    functions: [],
    gallery: [],
    rsvp: { ...texts.rsvp, contacts: [] },
  }
}

/** Starting content for a new wedding (kept for the seed command and older callers). */
export function createWeddingContent({ groomName, brideName, datetime, timeZone = 'Asia/Kolkata' }) {
  return createEventContent({ eventType: 'wedding', groomName, brideName, datetime, timeZone })
}
