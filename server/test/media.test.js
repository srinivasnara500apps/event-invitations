import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import {
  isCloudinaryUrl,
  optimizeImage,
  parseCloudinaryUrl,
  shareCardImage,
  withTransformation,
} from '../lib/mediaUrl.js'
import { audioFromVideo, isTrimmableMusic, musicClip, musicPageProblem, withMusicClip } from '../lib/musicUrl.js'
import { isYouTubeAddress, youTubeEmbedUrl, youTubeVideo } from '../lib/youTube.js'
import { createCloudinary, readCloudinaryConfig, signParams, UPLOAD_KINDS } from '../lib/cloudinary.js'
import { collectAssets, removeWeddingMedia } from '../lib/weddingMedia.js'
import { buildContentSecurityPolicy } from '../lib/contentSecurityPolicy.js'
import { buildWeddingHead, pickShareImage } from '../lib/pageMeta.js'
import { createSilentLogger, fakeCloudinaryApi } from './helpers.js'

const PHOTO = 'https://res.cloudinary.com/democloud/image/upload/v1712345678/wedding-invitations/abc123/couple_x1.jpg'
const SECRET = 'not-a-real-secret-for-tests'
const CONFIG = { cloudName: 'democloud', apiKey: '123456789012345', apiSecret: SECRET, folder: 'wedding-invitations' }

describe('Cloudinary addresses', () => {
  test('parses an uploaded file address', () => {
    assert.deepEqual(parseCloudinaryUrl(PHOTO), {
      cloudName: 'democloud',
      resourceType: 'image',
      publicId: 'wedding-invitations/abc123/couple_x1',
      transformations: [],
      version: 'v1712345678',
      format: 'jpg',
    })
    const audio = parseCloudinaryUrl('https://res.cloudinary.com/democloud/video/upload/v1/wedding-invitations/abc123/song.mp3')
    assert.equal(audio.resourceType, 'video')
    assert.equal(audio.publicId, 'wedding-invitations/abc123/song')
  })

  test('parses addresses with transformations, and without a version', () => {
    const parsed = parseCloudinaryUrl('https://res.cloudinary.com/democloud/image/upload/c_fill,w_400/e_sepia/folder/photo.png')
    assert.deepEqual(parsed.transformations, ['c_fill,w_400', 'e_sepia'])
    assert.equal(parsed.publicId, 'folder/photo')
    assert.equal(parsed.version, null)
  })

  test('other addresses are not Cloudinary uploads', () => {
    for (const value of [
      '/images/couple.jpg',
      'https://example.com/image/upload/x.jpg',
      'http://res.cloudinary.com/democloud/image/upload/v1/x.jpg',
      'https://res.cloudinary.com/democloud/image/fetch/https://example.com/x.jpg',
      'https://res.cloudinary.com/democloud/raw/upload/v1/x.pdf',
      '',
      null,
      42,
    ]) {
      assert.equal(isCloudinaryUrl(value), false, String(value))
    }
  })

  test('adds a transformation after existing ones, leaving other addresses alone', () => {
    assert.equal(
      optimizeImage(PHOTO, 900),
      'https://res.cloudinary.com/democloud/image/upload/f_auto,q_auto,c_limit,w_900/v1712345678/wedding-invitations/abc123/couple_x1.jpg',
    )
    assert.equal(
      withTransformation('https://res.cloudinary.com/d/image/upload/e_sepia/v2/a.jpg', 'w_10'),
      'https://res.cloudinary.com/d/image/upload/e_sepia/w_10/v2/a.jpg',
    )
    assert.equal(optimizeImage('/images/couple.jpg', 900), '/images/couple.jpg')
    assert.equal(optimizeImage('https://example.com/a.jpg', 900), 'https://example.com/a.jpg')
    // Music is never given image transformations.
    const song = 'https://res.cloudinary.com/d/video/upload/v1/a.mp3'
    assert.equal(optimizeImage(song, 900), song)
  })

  test('share cards are 1200×630 JPEGs cropped around faces', () => {
    assert.equal(
      shareCardImage(PHOTO),
      'https://res.cloudinary.com/democloud/image/upload/c_fill,g_faces,w_1200,h_630,f_jpg,q_auto/v1712345678/wedding-invitations/abc123/couple_x1.jpg',
    )
  })
})

describe('music addresses', () => {
  const VIDEO = 'https://res.cloudinary.com/democloud/video/upload/v1766100000/wedding-invitations/abc123/sangeet_x1.mov'
  const SOUND = 'https://res.cloudinary.com/democloud/video/upload/v1766100000/wedding-invitations/abc123/sangeet_x1.mp3'

  test("a video's sound is the same file asked for as MP3", () => {
    assert.equal(audioFromVideo(VIDEO), SOUND)
    assert.equal(audioFromVideo(SOUND), SOUND)
    assert.equal(audioFromVideo('https://res.cloudinary.com/d/video/upload/v1/folder/no-extension'), 'https://res.cloudinary.com/d/video/upload/v1/folder/no-extension.mp3')
    assert.equal(audioFromVideo(`${VIDEO}?_a=1`), `${SOUND}?_a=1`)
    // Photos and other sites are left alone.
    assert.equal(audioFromVideo(PHOTO), PHOTO)
    assert.equal(audioFromVideo('https://example.com/song.mp4'), 'https://example.com/song.mp4')
  })

  test('uploaded music can be cut to start and end times, which can be read back', () => {
    const clipped = withMusicClip(SOUND, { start: 12, end: 70.25 })
    assert.equal(clipped, 'https://res.cloudinary.com/democloud/video/upload/so_12,eo_70.3/v1766100000/wedding-invitations/abc123/sangeet_x1.mp3')
    assert.deepEqual(musicClip(clipped), { start: 12, end: 70.3 })
    // Changing the times replaces the cut instead of adding another.
    const later = withMusicClip(clipped, { start: null, end: 80 })
    assert.equal(later, 'https://res.cloudinary.com/democloud/video/upload/eo_80/v1766100000/wedding-invitations/abc123/sangeet_x1.mp3')
    assert.deepEqual(musicClip(later), { start: null, end: 80 })
    assert.equal(withMusicClip(later, {}), SOUND)
    assert.deepEqual(musicClip(SOUND), { start: null, end: null })
    // Converting keeps the cut; other transformations stay where they were.
    assert.equal(audioFromVideo(withMusicClip(VIDEO, { start: 5 })), withMusicClip(SOUND, { start: 5 }))
    assert.equal(
      withMusicClip('https://res.cloudinary.com/d/video/upload/e_volume:50/so_3/v1/a/b.mp3', { start: 5 }),
      'https://res.cloudinary.com/d/video/upload/e_volume:50/so_5/v1/a/b.mp3',
    )
    // The cut is part of the address, so the same file is still found for clean-up.
    assert.equal(parseCloudinaryUrl(clipped).publicId, 'wedding-invitations/abc123/sangeet_x1')
  })

  test('links to music sites without a player for other websites get a warning, by their exact domain', () => {
    assert.match(musicPageProblem('https://www.jiosaavn.com/song/alanati/abc'), /^This is a JioSaavn page, not a music file, and JioSaavn has no player .* guests will not hear it/)
    assert.match(musicPageProblem('https://open.spotify.com/track/1'), /Spotify page/)
    assert.match(musicPageProblem('https://www.instagram.com/reel/x/'), /Instagram page/)
    assert.match(musicPageProblem('https://www.jiosaavn.com/song/x'), /JioSaavn page/)
    assert.match(musicPageProblem('https://music.apple.com/in/album/x'), /Apple Music page/)
    // YouTube videos play through YouTube's player; other YouTube pages do not.
    assert.equal(musicPageProblem('https://youtu.be/GlxnC1rfz4E'), '')
    assert.match(musicPageProblem('https://www.youtube.com/@AdityaMusic'), /not a single video/)
    for (const fine of ['https://notyoutube.com/a.mp3', 'https://apple.com/a.mp3', SOUND, '/audio/a.mp3', '', null, 'not a url']) {
      assert.equal(musicPageProblem(fine), '', String(fine))
    }
  })

  test('YouTube song links are read as a video and where to start', () => {
    const id = 'GlxnC1rfz4E'
    for (const link of [
      `https://youtu.be/${id}`,
      `https://youtu.be/${id}?si=Ab12_cd`,
      `https://www.youtube.com/watch?v=${id}&list=PL1&index=2`,
      `https://m.youtube.com/watch?v=${id}`,
      `https://music.youtube.com/watch?v=${id}&feature=share`,
      `https://www.youtube.com/shorts/${id}`,
      `https://www.youtube.com/live/${id}`,
      `https://www.youtube.com/embed/${id}`,
      `https://www.youtube-nocookie.com/embed/${id}`,
      ` http://youtube.com/watch?v=${id} `,
    ]) {
      assert.deepEqual(youTubeVideo(link), { id, start: 0 }, link)
    }
    assert.equal(youTubeVideo(`https://youtu.be/${id}?t=95`).start, 95)
    assert.equal(youTubeVideo(`https://youtu.be/${id}?t=95s`).start, 95)
    assert.equal(youTubeVideo(`https://www.youtube.com/watch?v=${id}&t=1m35s`).start, 95)
    assert.equal(youTubeVideo(`https://www.youtube.com/watch?v=${id}&t=1h0m5s`).start, 3605)
    assert.equal(youTubeVideo(`https://youtu.be/${id}?t=soon`).start, 0)
    for (const other of [
      'https://www.youtube.com/@AdityaMusic',
      'https://www.youtube.com/playlist?list=PL1',
      'https://www.youtube.com/watch',
      'https://www.youtube.com/watch?v=short',
      `https://youtube.com.evil.example/watch?v=${id}`,
      `https://evil.example/watch?v=${id}`,
      `javascript:alert(1)//youtu.be/${id}`,
      SOUND,
      '',
      null,
    ]) {
      assert.equal(youTubeVideo(other), null, String(other))
    }
    assert.equal(isYouTubeAddress('https://www.youtube.com/@AdityaMusic'), true)
    assert.equal(isYouTubeAddress(SOUND), false)
  })

  test("a YouTube video plays in YouTube's privacy-enhanced player, inline on phones", () => {
    assert.equal(youTubeEmbedUrl('https://youtu.be/GlxnC1rfz4E'), 'https://www.youtube-nocookie.com/embed/GlxnC1rfz4E?rel=0&playsinline=1')
    assert.equal(youTubeEmbedUrl('https://youtu.be/GlxnC1rfz4E?t=1m35s'), 'https://www.youtube-nocookie.com/embed/GlxnC1rfz4E?rel=0&playsinline=1&start=95')
    assert.equal(youTubeEmbedUrl('https://www.jiosaavn.com/song/x'), null)
    assert.equal(youTubeEmbedUrl(SOUND), null)
  })

  test('only music on Cloudinary can be cut', () => {
    assert.equal(isTrimmableMusic(SOUND), true)
    assert.equal(isTrimmableMusic(PHOTO), false)
    assert.equal(isTrimmableMusic('/audio/mangala-vadyam-placeholder.mp3'), false)
    assert.equal(withMusicClip('/audio/a.mp3', { start: 5 }), '/audio/a.mp3')
    assert.equal(withMusicClip(PHOTO, { start: 5 }), PHOTO)
  })
})

describe('Cloudinary settings', () => {
  test('nothing set means uploads are off', () => {
    assert.equal(readCloudinaryConfig({}), null)
  })

  test('reads CLOUDINARY_URL or the three separate variables', () => {
    assert.deepEqual(readCloudinaryConfig({ CLOUDINARY_URL: `cloudinary://123:${SECRET}@democloud` }), {
      cloudName: 'democloud',
      apiKey: '123',
      apiSecret: SECRET,
      folder: 'wedding-invitations',
      folderMode: null,
    })
    assert.deepEqual(
      readCloudinaryConfig({
        CLOUDINARY_CLOUD_NAME: 'democloud',
        CLOUDINARY_API_KEY: '123',
        CLOUDINARY_API_SECRET: SECRET,
        CLOUDINARY_FOLDER: '/clients/weddings/',
        CLOUDINARY_FOLDER_MODE: 'Fixed',
      }),
      { cloudName: 'democloud', apiKey: '123', apiSecret: SECRET, folder: 'clients/weddings', folderMode: 'fixed' },
    )
  })

  test('refuses partial, malformed or placeholder settings without repeating the secret', () => {
    const cases = [
      { CLOUDINARY_CLOUD_NAME: 'democloud', CLOUDINARY_API_SECRET: SECRET },
      { CLOUDINARY_URL: `https://123:${SECRET}@democloud` },
      { CLOUDINARY_URL: 'cloudinary://123:<your_api_secret>@democloud' },
      { CLOUDINARY_URL: `cloudinary://123:${SECRET}@demo.cloud` },
      { CLOUDINARY_URL: `cloudinary://123:${SECRET}@democloud`, CLOUDINARY_FOLDER: '../elsewhere' },
      { CLOUDINARY_URL: `cloudinary://123:${SECRET}@democloud`, CLOUDINARY_FOLDER_MODE: 'auto' },
    ]
    for (const env of cases) {
      assert.throws(
        () => readCloudinaryConfig(env),
        (error) => !error.message.includes(SECRET),
        JSON.stringify(Object.keys(env)),
      )
    }
  })
})

describe('Cloudinary signatures', () => {
  test("matches Cloudinary's documented example", () => {
    assert.equal(
      signParams({ eager: 'w_400,h_300,c_pad|w_260,h_200,c_crop', public_id: 'sample_image', timestamp: 1315060510 }, 'abcd'),
      'bfd09f95f331f558cbd1320e67aa8d488770583e',
    )
  })

  test('upload permission is limited to the wedding folder and accepted formats', async () => {
    const api = fakeCloudinaryApi({ folderMode: 'dynamic' })
    const cloudinary = createCloudinary(CONFIG, { fetch: api.fetch, now: () => 1_800_000_000_000 })
    const upload = await cloudinary.signUpload({ weddingId: 'abc123', kind: 'image' })
    assert.equal(upload.url, 'https://api.cloudinary.com/v1_1/democloud/image/upload')
    // Dynamic folders (accounts made since June 2024): the Media Library folder and the address prefix are set separately.
    assert.equal(upload.fields.asset_folder, 'wedding-invitations/abc123')
    assert.equal(upload.fields.public_id_prefix, 'wedding-invitations/abc123')
    assert.equal(upload.fields.folder, undefined)
    assert.equal(upload.fields.allowed_formats, UPLOAD_KINDS.image.formats.join(','))
    assert.equal(upload.fields.timestamp, 1_800_000_000)
    assert.equal(upload.fields.api_key, CONFIG.apiKey)
    assert.equal(upload.fields.use_filename, 'true')
    assert.equal(upload.expiresAt, new Date(1_800_003_600_000).toISOString())
    assert.equal(upload.maxBytes, UPLOAD_KINDS.image.maxBytes)
    assert.ok(!JSON.stringify(upload).includes(SECRET), 'the secret never leaves the server')

    const { signature, api_key: apiKey, ...signed } = upload.fields
    const payload = Object.keys(signed)
      .sort()
      .map((key) => `${key}=${signed[key]}`)
      .join('&')
    assert.equal(signature, createHash('sha1').update(payload + SECRET).digest('hex'))

    const audio = await cloudinary.signUpload({ weddingId: 'abc123', kind: 'audio' })
    assert.equal(audio.url, 'https://api.cloudinary.com/v1_1/democloud/video/upload')
    // Videos (for their sound) go to the same place, up to what Cloudinary converts on the free plan.
    const video = await cloudinary.signUpload({ weddingId: 'abc123', kind: 'video' })
    assert.equal(video.url, 'https://api.cloudinary.com/v1_1/democloud/video/upload')
    assert.equal(video.fields.allowed_formats, 'mp4,mov,m4v,webm')
    assert.equal(video.fields.asset_folder, 'wedding-invitations/abc123')
    assert.equal(video.maxBytes, 40 * 1024 * 1024)
    await assert.rejects(cloudinary.signUpload({ weddingId: 'abc123', kind: 'pdf' }))
    assert.equal(api.requests.filter((r) => r.path.endsWith('/config')).length, 1, 'the folder mode is asked once')
  })

  test('older accounts with fixed folders get the folder parameter', async () => {
    const cloudinary = createCloudinary(CONFIG, { fetch: fakeCloudinaryApi({ folderMode: 'fixed' }).fetch })
    const { fields } = await cloudinary.signUpload({ weddingId: 'abc123', kind: 'image' })
    assert.equal(fields.folder, 'wedding-invitations/abc123')
    assert.equal(fields.asset_folder, undefined)
    assert.equal(fields.public_id_prefix, undefined)
  })

  test('a folder mode set in the settings skips the question; a failed question is asked again', async () => {
    const quiet = fakeCloudinaryApi()
    const configured = createCloudinary({ ...CONFIG, folderMode: 'fixed' }, { fetch: quiet.fetch })
    assert.equal((await configured.signUpload({ weddingId: 'w', kind: 'image' })).fields.folder, 'wedding-invitations/w')
    assert.equal(quiet.requests.length, 0)

    let online = false
    const working = fakeCloudinaryApi()
    const flaky = createCloudinary(CONFIG, {
      fetch: async (...args) => {
        if (!online) throw new TypeError('fetch failed')
        return working.fetch(...args)
      },
    })
    await assert.rejects(flaky.signUpload({ weddingId: 'w', kind: 'image' }), /Could not reach Cloudinary/)
    online = true
    assert.equal((await flaky.signUpload({ weddingId: 'w', kind: 'image' })).fields.asset_folder, 'wedding-invitations/w')
  })

  test('recognises only files on its own cloud', () => {
    const cloudinary = createCloudinary(CONFIG)
    assert.deepEqual(cloudinary.assetFromUrl(PHOTO), { resourceType: 'image', publicId: 'wedding-invitations/abc123/couple_x1' })
    assert.equal(cloudinary.assetFromUrl(PHOTO.replace('democloud', 'othercloud')), null)
    assert.equal(cloudinary.assetFromUrl('/images/a.jpg'), null)
  })
})

const asset = (publicId, resourceType = 'image') => ({ resourceType, publicId })
const urlOf = ({ resourceType, publicId }) =>
  `https://res.cloudinary.com/democloud/${resourceType}/upload/v1/${publicId}.${resourceType === 'image' ? 'jpg' : 'mp3'}`

describe('Cloudinary Admin API client', () => {
  test('lists every page of photos and audio, signing in with Basic auth', async () => {
    const files = [1, 2, 3, 4, 5].map((n) => asset(`wedding-invitations/w1/p${n}`)).concat(asset('wedding-invitations/w1/song', 'video'))
    const api = fakeCloudinaryApi({ files, pageSize: 2 })
    const cloudinary = createCloudinary(CONFIG, { fetch: api.fetch })
    const listed = await cloudinary.listAssets('wedding-invitations/w1/')
    assert.equal(listed.length, 6)
    assert.equal(api.requests.filter((r) => r.path.endsWith('/image/upload')).length, 3)
    assert.equal(
      api.requests[0].headers.Authorization,
      `Basic ${Buffer.from(`${CONFIG.apiKey}:${SECRET}`).toString('base64')}`,
    )
  })

  test('deletes in batches of 100 and counts what failed', async () => {
    const files = Array.from({ length: 150 }, (_, n) => asset(`wedding-invitations/w1/p${n}`))
    const api = fakeCloudinaryApi({ files })
    const cloudinary = createCloudinary(CONFIG, { fetch: api.fetch })
    const result = await cloudinary.deleteAssets([...files, asset('wedding-invitations/w1/gone')])
    assert.deepEqual(result, { deleted: 151, failed: 0 })
    assert.deepEqual(
      api.requests.map((r) => r.search.getAll('public_ids[]').length),
      [100, 51],
    )

    const broken = createCloudinary(CONFIG, { fetch: fakeCloudinaryApi({ files, failDeletes: true }).fetch })
    assert.deepEqual(await broken.deleteAssets(files.slice(0, 3)), { deleted: 0, failed: 3 })
  })

  test('errors name the problem, never the secret', async () => {
    const cloudinary = createCloudinary(CONFIG, { fetch: fakeCloudinaryApi({ status: 401 }).fetch })
    await assert.rejects(cloudinary.ping(), (error) => error.status === 401 && !error.message.includes(SECRET))
    const offline = createCloudinary(CONFIG, {
      fetch: async () => {
        throw new TypeError('fetch failed')
      },
    })
    await assert.rejects(offline.ping(), /Could not reach Cloudinary/)
  })
})

describe('cleaning up a deleted wedding', () => {
  const own = (name, type) => asset(`wedding-invitations/w1/${name}`, type)

  test('collects the Cloudinary files a wedding shows', () => {
    const cloudinary = createCloudinary(CONFIG)
    const content = {
      groom: { photo: { src: urlOf(own('groom')) } },
      gallery: [{ src: urlOf(own('a')) }, { src: optimizeImage(urlOf(own('a')), 900) }, { src: '/images/x.jpg' }],
      music: { src: urlOf(own('song', 'video')) },
    }
    assert.deepEqual(
      collectAssets(content, cloudinary).map(cloudinary.assetKey).sort(),
      ['image:wedding-invitations/w1/a', 'image:wedding-invitations/w1/groom', 'video:wedding-invitations/w1/song'],
    )
    // Music taken from a video, cut to a part, is still that video.
    const fromVideo = withMusicClip(audioFromVideo(urlOf(own('sangeet', 'video'))), { start: 4, end: 60 })
    assert.deepEqual(collectAssets({ music: { src: fromVideo } }, cloudinary).map(cloudinary.assetKey), ['video:wedding-invitations/w1/sangeet'])
  })

  test("removes the wedding's files, keeping those another wedding shows and anything outside the app's folder", async () => {
    const shared = own('shared')
    const outside = asset('family-album/grandma')
    const fromCopiedWedding = asset('wedding-invitations/w0/original')
    const files = [own('a'), own('unsaved-upload'), own('song', 'video'), shared, outside, fromCopiedWedding]
    const api = fakeCloudinaryApi({ files })
    const cloudinary = createCloudinary(CONFIG, { fetch: api.fetch })

    const result = await removeWeddingMedia({
      weddingId: 'w1',
      content: {
        gallery: [urlOf(own('a')), urlOf(shared), urlOf(outside), urlOf(fromCopiedWedding)].map((src) => ({ src })),
        music: { src: urlOf(own('song', 'video')) },
      },
      otherContents: [{ gallery: [{ src: urlOf(shared) }] }, { gallery: [{ src: urlOf(fromCopiedWedding) }] }],
      cloudinary,
      logger: createSilentLogger(),
    })

    assert.deepEqual(result, { removed: 3, kept: 2, failed: 0 })
    assert.deepEqual([...api.stored.keys()].sort(), [
      'image:family-album/grandma',
      'image:wedding-invitations/w0/original',
      'image:wedding-invitations/w1/shared',
    ])
    assert.ok(api.requests.some((r) => r.method === 'DELETE' && r.path === '/v1_1/democloud/folders/wedding-invitations/w1'))
  })

  test('reports a Cloudinary failure instead of throwing', async () => {
    const logger = createSilentLogger()
    const cloudinary = createCloudinary(CONFIG, { fetch: fakeCloudinaryApi({ status: 500 }).fetch })
    const result = await removeWeddingMedia({ weddingId: 'w1', content: {}, otherContents: [], cloudinary, logger })
    assert.equal(result.failed, 1)
    assert.equal(logger.entries.warn.length, 1)
  })
})

describe('Content-Security-Policy', () => {
  test('allows only what the site uses', () => {
    const policy = buildContentSecurityPolicy()
    const directives = Object.fromEntries(policy.split('; ').map((part) => [part.split(' ')[0], part.split(' ').slice(1)]))
    // Only this site's scripts, and YouTube's player API for a song given as a YouTube link.
    assert.deepEqual(directives['script-src'], ["'self'", 'https://www.youtube.com'])
    assert.deepEqual(directives['object-src'], ["'none'"])
    assert.deepEqual(directives['frame-ancestors'], ["'self'"])
    assert.ok(directives['connect-src'].includes('https://api.cloudinary.com'))
    assert.ok(!directives['connect-src'].includes('ws:'))
    assert.ok(directives['frame-src'].includes('https://*.google.com'))
    // YouTube's player frame, for a song given as a YouTube link (privacy-enhanced domain only).
    assert.ok(directives['frame-src'].includes('https://www.youtube-nocookie.com'))
    assert.ok(!directives['frame-src'].some((source) => /^https:\/\/(\*\.|www\.)?youtube\.com$/.test(source)))
    assert.ok(directives['font-src'].includes('https://fonts.gstatic.com'))
  })

  test('development allows hot reload; private pages refuse every frame', () => {
    assert.match(buildContentSecurityPolicy({ development: true }), /connect-src [^;]*ws:/)
    assert.match(buildContentSecurityPolicy({ frameAncestors: "'none'" }), /frame-ancestors 'none'/)
  })
})

describe('link-preview image', () => {
  const base = { slug: 'a-weds-b', groom: { displayName: 'A' }, bride: { displayName: 'B' }, muhurtham: {} }
  const card = shareCardImage(PHOTO)

  test('an uploaded preview image is cropped to a 1200×630 card', () => {
    assert.deepEqual(pickShareImage({ ...base, meta: { image: { src: PHOTO, width: 4000, height: 3000, alt: 'Us' } } }), {
      src: card,
      width: 1200,
      height: 630,
      alt: 'Us',
    })
  })

  test('another address is used as entered', () => {
    const image = { src: '/images/share.jpg', width: 1200, height: 630 }
    assert.deepEqual(pickShareImage({ ...base, meta: { image } }), image)
  })

  test('without one, an uploaded couple photo is used, then any gallery photo, then a portrait', () => {
    const other = PHOTO.replace('couple_x1', 'family')
    const portrait = PHOTO.replace('couple_x1', 'groom')
    const gallery = [
      { src: '/images/local.jpg', category: 'couple' },
      { src: other, category: 'family' },
      { src: PHOTO, category: 'couple', alt: 'The couple' },
    ]
    assert.equal(pickShareImage({ ...base, gallery }).src, card)
    assert.equal(pickShareImage({ ...base, gallery: gallery.slice(0, 2) }).src, shareCardImage(other))
    assert.equal(pickShareImage({ ...base, groom: { ...base.groom, photo: { src: portrait } } }).src, shareCardImage(portrait))
    assert.equal(pickShareImage({ ...base, gallery: gallery.slice(0, 1) }), null)
  })

  test('the page head carries the card and its size', () => {
    const head = buildWeddingHead({ ...base, gallery: [{ src: PHOTO, category: 'couple' }] }, { siteUrl: 'https://invites.example' })
    assert.ok(head.includes(`<meta property="og:image" content="${card}" />`))
    assert.ok(head.includes('<meta property="og:image:width" content="1200" />'))
    assert.ok(head.includes('<meta property="og:image:height" content="630" />'))
  })
})
