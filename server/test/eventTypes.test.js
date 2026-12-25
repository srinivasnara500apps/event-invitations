import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import {
  calendarTitle,
  describeEvent,
  EVENT_TYPES,
  eventTypeOf,
  honoreeLine,
  honoreeNames,
  occasionPhrase,
  occasionTitle,
  slugSource,
} from '../lib/eventTypes.js'
import { createEventContent, sanitizeWeddingContent, toPublicWedding } from '../lib/weddingContent.js'
import { describeWedding, pickShareImage } from '../lib/pageMeta.js'
import { slugify } from '../lib/slug.js'
import { buildRsvpMessage } from '../../src/utils/rsvp.js'

const DATE = '2027-02-26T10:30:00+05:30'
const wedding = { groom: { displayName: 'Ravi' }, bride: { displayName: 'Sita' } }
const birthday = { eventType: 'birthday', host: { displayName: 'Aarav', title: '1st Birthday' } }
const temple = { eventType: 'temple', host: { displayName: 'Sri Venkateswara Temple', title: 'Brahmotsavam 2027' } }

describe('event types', () => {
  test('content without a known type is a wedding', () => {
    assert.equal(eventTypeOf({}), 'wedding')
    assert.equal(eventTypeOf(null), 'wedding')
    assert.equal(eventTypeOf({ eventType: 'party' }), 'wedding')
    assert.equal(eventTypeOf(birthday), 'birthday')
  })

  test('names and occasions read naturally for every type', () => {
    assert.deepEqual(honoreeNames(wedding), ['Ravi', 'Sita'])
    assert.equal(honoreeLine(wedding), 'Ravi & Sita')
    assert.deepEqual(honoreeNames(birthday), ['Aarav'])
    assert.deepEqual(honoreeNames({ ...birthday, groom: { displayName: 'Left over' } }), ['Aarav'], 'names of another type are ignored')

    assert.equal(occasionPhrase(wedding), 'the wedding of Ravi and Sita')
    assert.equal(occasionPhrase(birthday), 'the 1st Birthday of Aarav')
    assert.equal(occasionPhrase(temple), 'the Brahmotsavam 2027 at Sri Venkateswara Temple')
    assert.equal(occasionTitle({ eventType: 'housewarming', host: { displayName: 'Ravi & Sita' } }), 'Gruhapravesam', 'default occasion')

    assert.equal(calendarTitle(wedding), 'Wedding of Ravi & Sita')
    assert.equal(calendarTitle(birthday), '1st Birthday · Aarav')
  })

  test('link previews describe each type unless the team wrote their own', () => {
    assert.deepEqual(describeEvent(wedding, 'Friday, 26 February 2027'), {
      title: 'Ravi weds Sita · Wedding Invitation',
      description: 'You are warmly invited to the wedding of Ravi and Sita on Friday, 26 February 2027.',
    })
    assert.deepEqual(describeEvent(birthday), {
      title: '1st Birthday · Aarav · Birthday Invitation',
      description: 'You are warmly invited to the 1st Birthday of Aarav.',
    })
    assert.equal(describeEvent({ eventType: 'special' }).title, 'Invitation')
    assert.equal(describeEvent({ ...temple, meta: { title: 'Own title' } }).title, 'Own title')

    assert.deepEqual(describeWedding({ ...birthday, muhurtham: { datetime: DATE } }), {
      title: '1st Birthday · Aarav · Birthday Invitation',
      description: 'You are warmly invited to the 1st Birthday of Aarav on Friday, 26 February 2027.',
    })
  })

  test('new links come from the names', () => {
    const link = (input) => slugify(slugSource(input), input.eventType === 'wedding' ? 'wedding' : 'invitation')
    assert.equal(link({ eventType: 'wedding', groomName: 'Sai Krishna', brideName: 'Sri Lakshmi' }), 'sai-krishna-weds-sri-lakshmi')
    assert.equal(link({ eventType: 'birthday', hostName: 'Aarav', eventTitle: '1st Birthday' }), 'aarav-1st-birthday')
    assert.equal(link({ eventType: 'housewarming', hostName: 'Ravi & Sita' }), 'ravi-sita-gruhapravesam')
    assert.equal(link({ eventType: 'temple', hostName: 'శ్రీ ఆలయం', eventTitle: 'ఉత్సవం' }), 'invitation', 'Telugu-only names')
    assert.equal(slugSource({ eventType: 'birthday', hostName: '  ' }), '')
  })

  test('the RSVP message names the occasion', () => {
    const message = buildRsvpMessage({ guestName: 'Kiran', attending: true, guests: 2, occasion: occasionPhrase(birthday), dateLabel: 'Friday' })
    assert.match(message, /Kiran will be happy to attend the 1st Birthday of Aarav on Friday\./)
  })
})

describe('starting texts and checks for each type', () => {
  test('every type starts with valid content suited to it', () => {
    for (const eventType of EVENT_TYPES) {
      const draft = createEventContent({ eventType, groomName: 'Ravi', brideName: 'Sita', hostName: 'Aarav', datetime: DATE })
      const { content, errors } = sanitizeWeddingContent(draft)
      assert.deepEqual(errors, [], eventType)
      assert.equal(content.eventType, eventType)
      assert.equal(content.muhurtham.datetime, DATE)
      if (eventType === 'wedding') {
        assert.equal(content.groom.displayName, 'Ravi')
        assert.equal(content.host, undefined)
        assert.ok(content.muhurtham.mantra, 'the mangalya mantra is for weddings')
      } else {
        assert.equal(content.host.displayName, 'Aarav')
        assert.equal(content.groom, undefined)
        assert.equal(content.muhurtham.mantra, undefined)
        assert.doesNotMatch(JSON.stringify(content), /bride|groom|couple|wedding/i, `${eventType} texts mention a wedding`)
      }
    }
  })

  test('blessings: weddings, housewarmings and temple events start with Ganesha; birthdays and others without', () => {
    const blessed = EVENT_TYPES.filter((eventType) => createEventContent({ eventType, hostName: 'A', datetime: DATE }).blessings)
    assert.deepEqual(blessed, ['wedding', 'housewarming', 'temple'])
  })

  test('the occasion name given when creating is used, with a default for most types', () => {
    assert.equal(createEventContent({ eventType: 'birthday', hostName: 'A', eventTitle: '1st Birthday', datetime: DATE }).host.title, '1st Birthday')
    assert.equal(createEventContent({ eventType: 'birthday', hostName: 'A', datetime: DATE }).host.title, 'Birthday Celebration')
    assert.equal(createEventContent({ eventType: 'unknown', groomName: 'R', brideName: 'S', datetime: DATE }).eventType, 'wedding')
  })

  test('a wedding needs the couple; every other type needs the host instead', () => {
    const paths = (content) => sanitizeWeddingContent({ muhurtham: { datetime: DATE }, ...content }).errors.map((e) => e.path)
    assert.deepEqual(paths({}), ['groom.displayName', 'bride.displayName'])
    assert.deepEqual(paths({ eventType: 'birthday' }), ['host.displayName'])
    assert.deepEqual(paths({ eventType: 'birthday', host: { title: 'Only a title' } }), ['host.displayName'], 'reported once')
    assert.deepEqual(paths(birthday), [])
    assert.deepEqual(paths({ eventType: 'party', ...wedding }), ['eventType'])
  })

  test('names are listed before later fields, in page order', () => {
    const { errors } = sanitizeWeddingContent({ eventType: 'temple', muhurtham: { datetime: 'soon' } })
    assert.deepEqual(errors.map((e) => e.path), ['host.displayName', 'muhurtham.datetime'])
  })

  test('photos get a category that suits the type', () => {
    const photos = [{ src: 'https://example.com/a.jpg' }, { src: 'https://example.com/b.jpg', category: 'bride' }, { src: 'https://example.com/c.jpg', category: 'family' }]
    const categories = (content) => sanitizeWeddingContent({ muhurtham: { datetime: DATE }, ...content, gallery: photos }).content.gallery.map((p) => p.category)
    assert.deepEqual(categories(wedding), ['couple', 'bride', 'family'])
    assert.deepEqual(categories(birthday), ['event', 'event', 'family'])
  })

  test('guests receive only the names that belong to the type', () => {
    const content = { ...birthday, groom: { displayName: 'Kept from before' }, bride: { displayName: 'Kept too' } }
    const forGuests = toPublicWedding({ slug: 'aarav', content })
    assert.equal(forGuests.host.displayName, 'Aarav')
    assert.equal('groom' in forGuests, false)
    assert.equal('bride' in forGuests, false)

    const weddingForGuests = toPublicWedding({ slug: 'ravi', content: { ...wedding, host: { displayName: 'Old host' } } })
    assert.equal('host' in weddingForGuests, false)
    assert.equal(weddingForGuests.groom.displayName, 'Ravi')
  })

  test('a blessing picture is saved with its description and must be a secure address', () => {
    const image = { src: 'https://res.cloudinary.com/democloud/image/upload/v1/wedding-invitations/abc/deity.jpg', alt: 'Lord Venkateswara' }
    const saved = sanitizeWeddingContent({ ...temple, muhurtham: { datetime: DATE }, blessings: { deityTelugu: 'ఓం నమో వేంకటేశాయ', image } })
    assert.deepEqual(saved.errors, [])
    assert.deepEqual(saved.content.blessings.image, image)
    assert.equal(toPublicWedding({ slug: 'temple', content: saved.content }).blessings.image.src, image.src)

    const insecure = sanitizeWeddingContent({ ...temple, muhurtham: { datetime: DATE }, blessings: { image: { src: 'http://example.com/deity.jpg' } } })
    assert.deepEqual(insecure.errors.map((e) => e.path), ['blessings.image.src'])
  })

  test('the blessing picture is the link preview when there is no other photo', () => {
    const src = 'https://res.cloudinary.com/democloud/image/upload/v1/wedding-invitations/abc/deity.jpg'
    const shared = pickShareImage({ ...temple, blessings: { image: { src, alt: 'Lord Venkateswara' } } })
    assert.match(shared.src, /deity\.jpg$/)
    assert.equal(shared.alt, 'Lord Venkateswara')

    const withHostPhoto = { ...temple, host: { ...temple.host, photo: { src: src.replace('deity', 'temple') } }, blessings: { image: { src } } }
    assert.match(pickShareImage(withHostPhoto).src, /temple\.jpg$/, "the host's photo comes first")
  })
})
