import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { compact } from './compact.js'
import { privateCode, slugify } from './slug.js'
import { formatDuration, formatWeddingDate, isoToWallTime, isValidTimeZone, keepWallTime, parseDuration, wallTimeToIso } from './time.js'
import {
  checkFileSize,
  checkFileType,
  describeCloudinaryError,
  fileExtension,
  formatBytes,
  scaleToFit,
  titleFromFileName,
} from './upload.js'

describe('venue times', () => {
  test('a time typed on the venue clock is stored with the venue offset', () => {
    assert.equal(wallTimeToIso('2027-02-26T10:42', 'Asia/Kolkata'), '2027-02-26T10:42:00+05:30')
    assert.equal(wallTimeToIso('2027-03-01T09:00', 'Asia/Kathmandu'), '2027-03-01T09:00:00+05:45')
  })

  test('daylight saving gives each date its own offset', () => {
    assert.equal(wallTimeToIso('2027-07-10T18:30', 'America/New_York'), '2027-07-10T18:30:00-04:00')
    assert.equal(wallTimeToIso('2027-01-10T18:30', 'America/New_York'), '2027-01-10T18:30:00-05:00')
  })

  test('a stored time reads back on the venue clock, whatever the viewer’s own zone', () => {
    assert.equal(isoToWallTime('2027-02-26T10:42:00+05:30', 'Asia/Kolkata'), '2027-02-26T10:42')
    assert.equal(isoToWallTime('2027-02-26T10:42:00+05:30', 'America/New_York'), '2027-02-26T00:12')
  })

  test('clock readings survive a round trip all year in a daylight-saving zone', () => {
    for (let hours = 0; hours < 24 * 365; hours += 5) {
      const wall = isoToWallTime(new Date(Date.UTC(2027, 0, 1) + hours * 3_600_000).toISOString(), 'Europe/Berlin')
      assert.equal(isoToWallTime(wallTimeToIso(wall, 'Europe/Berlin'), 'Europe/Berlin'), wall)
    }
  })

  test('changing the time zone keeps the clock reading', () => {
    assert.equal(keepWallTime('2027-02-26T10:42:00+05:30', 'Asia/Kolkata', 'Europe/London'), '2027-02-26T10:42:00+00:00')
  })

  test('unknown zones and empty values are handled', () => {
    assert.equal(isValidTimeZone('Asia/Kolkata'), true)
    assert.equal(isValidTimeZone('Mars/Base'), false)
    assert.equal(wallTimeToIso('2027-02-26T10:42', 'Mars/Base'), '')
    assert.equal(isoToWallTime('', 'Asia/Kolkata'), '')
    assert.equal(formatWeddingDate('not a date', 'Asia/Kolkata'), '')
  })
})

describe('change tracking', () => {
  test('blank values, untouched rows and blank lines do not count', () => {
    assert.deepEqual(
      compact({ a: '', b: { c: [] }, rows: [{ id: 'x' }, { id: 'y', name: 'Haldi' }], off: false, zero: 0, lines: ['a', ''] }),
      { rows: [{ id: 'y', name: 'Haldi' }], zero: 0, lines: ['a'] },
    )
    assert.equal(compact({ photo: { src: '', alt: '  ' } }), undefined)
  })
})

describe('links', () => {
  test('suggested links follow the server rules', () => {
    assert.equal(slugify('Sai Krishna weds Śrī Lakshmi'), 'sai-krishna-weds-sri-lakshmi')
    assert.equal(slugify('admin'), 'wedding')
  })

  test('private codes avoid look-alike characters', () => {
    for (let i = 0; i < 50; i++) assert.match(privateCode(), /^[a-hjkmnp-z2-9]{4}$/)
  })
})

describe('uploads', () => {
  const IMAGE = { kind: 'image', formats: ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif'], maxBytes: 10 * 1024 * 1024 }

  test('file types are checked by extension, case-insensitively', () => {
    assert.equal(fileExtension('IMG_0001.HEIC'), 'heic')
    assert.equal(fileExtension('no-extension'), '')
    assert.equal(checkFileType({ name: 'Couple.JPG' }, IMAGE), '')
    assert.equal(checkFileType({ name: 'IMG_0001.heic' }, IMAGE), '')
    assert.match(checkFileType({ name: 'invite.pdf' }, IMAGE), /not a photo .* Use JPG, PNG, WEBP, HEIC or HEIF\./)
    assert.match(checkFileType({ name: 'song.wav' }, { kind: 'audio', formats: ['mp3', 'm4a'] }), /not a music file/)
    const VIDEO = { kind: 'video', formats: ['mp4', 'mov', 'm4v', 'webm'] }
    assert.equal(checkFileType({ name: 'IMG_2041.MOV' }, VIDEO), '')
    assert.match(checkFileType({ name: 'clip.avi' }, VIDEO), /not a video .* Use MP4, MOV, M4V or WEBM\./)
  })

  test('sizes are checked after photos are made smaller, with readable numbers', () => {
    assert.equal(formatBytes(512), '1 KB')
    assert.equal(formatBytes(1.5 * 1024 * 1024), '1.5 MB')
    assert.equal(formatBytes(10 * 1024 * 1024), '10 MB')
    assert.equal(checkFileSize({ name: 'a.jpg', size: 9 * 1024 * 1024 }, IMAGE), '')
    assert.match(checkFileSize({ name: 'a.jpg', size: 12 * 1024 * 1024 }, IMAGE), /12 MB; the most allowed is 10 MB/)
    assert.match(
      checkFileSize({ name: 'sangeet.mp4', size: 55 * 1024 * 1024 }, { kind: 'video', maxBytes: 40 * 1024 * 1024 }),
      /55 MB; the most allowed is 40 MB\. Trim it to the part with the music/,
    )
  })

  test('large photos are scaled to fit 2560 pixels, keeping their shape; small ones are left alone', () => {
    assert.deepEqual(scaleToFit(6000, 4000), { width: 2560, height: 1707 })
    assert.deepEqual(scaleToFit(3000, 4000), { width: 1920, height: 2560 })
    assert.deepEqual(scaleToFit(1200, 800), { width: 1200, height: 800 })
  })

  test('a music file name becomes a readable track name', () => {
    assert.equal(titleFromFileName('01_Nadaswaram-Melam.mp3'), 'Nadaswaram Melam')
    assert.equal(titleFromFileName('Mangala Vadyam (instrumental).m4a'), 'Mangala Vadyam (instrumental)')
    assert.equal(titleFromFileName('2024.mp3'), '2024')
    assert.equal(titleFromFileName('Video Song Nuvvostanante.mp4'), 'Video Song Nuvvostanante')
  })

  test("names a phone or camera gave a file are not used as track names", () => {
    for (const name of ['IMG_2041.MOV', 'VID-20250514-WA0003.mp4', 'PXL_20240101_120000123.mp4', 'WhatsApp Video 2024-05-14 at 18.30.12.mp4', 'video.mp4']) {
      assert.equal(titleFromFileName(name), '', name)
    }
  })

  test('times in a song are written as minutes and seconds', () => {
    assert.equal(parseDuration(''), null)
    assert.equal(parseDuration('75'), 75)
    assert.equal(parseDuration('1:15'), 75)
    assert.equal(parseDuration(' 1:15.5 '), 75.5)
    assert.equal(parseDuration('1:02:03'), 3723)
    for (const bad of ['0:60', '1:60:00', 'abc', '1:', ':5', '-3']) assert.ok(Number.isNaN(parseDuration(bad)), bad)
    assert.equal(formatDuration(75), '1:15')
    assert.equal(formatDuration(75.5), '1:15.5')
    assert.equal(formatDuration(0), '0:00')
    assert.equal(formatDuration(3723), '1:02:03')
    assert.equal(formatDuration(null), '')
  })

  test("Cloudinary's refusals become clear messages", () => {
    assert.match(describeCloudinaryError(400, 'File size too large. Got 20000000. Maximum is 10485760.').message, /larger than/)
    assert.equal(describeCloudinaryError(400, 'Image file format pdf not allowed').retry, false)
    assert.match(describeCloudinaryError(401, 'Invalid Signature abc').message, /media:check/)
    assert.equal(describeCloudinaryError(503, '').retry, true)
  })
})
