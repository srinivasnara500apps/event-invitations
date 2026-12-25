/**
 * Uploaded music on Cloudinary: cutting it to the part that plays, and turning a video into its sound.
 * Used by the admin panel (and tested in Node), so it uses no Node APIs; kept apart from mediaUrl.js so
 * guest pages do not load it.
 *
 * Music on Cloudinary is filed as "video", and so are videos. Either can be trimmed by start and end
 * offsets in the address (so_ and eo_, in seconds), e.g.
 *   https://res.cloudinary.com/<cloud>/video/upload/so_12,eo_70/v1712345678/wedding-invitations/<id>/song.mp3
 * and a video plays only its sound when asked for as MP3; Cloudinary makes that file the first time.
 */

import { parseCloudinaryUrl } from './mediaUrl.js'
import { isYouTubeAddress, youTubeVideo } from './youTube.js'

const CLIP = /^(?:so|eo)_\d+(?:\.\d+)?(?:,(?:so|eo)_\d+(?:\.\d+)?)?$/

function parseMusic(value) {
  const parsed = parseCloudinaryUrl(value)
  return parsed?.resourceType === 'video' ? parsed : null
}

/** Is this uploaded music (or a video's sound) that can be trimmed? */
export function isTrimmableMusic(value) {
  return parseMusic(value) !== null
}

/** The part that plays, in seconds: `{ start, end }`, each null when not set. */
export function musicClip(value) {
  const parsed = parseMusic(value)
  const segment = parsed?.transformations.find((part) => CLIP.test(part)) ?? ''
  const read = (key) => {
    const match = new RegExp(`(?:^|,)${key}_(\\d+(?:\\.\\d+)?)`).exec(segment)
    return match ? Number(match[1]) : null
  }
  return { start: read('so'), end: read('eo') }
}

const seconds = (value) => String(Math.round(value * 10) / 10)

/**
 * The same music, playing only from `start` to `end` seconds (null for the beginning or the end).
 * With `format`, the file is delivered in that format: "mp3" turns a video into just its sound.
 * Other addresses are returned unchanged.
 */
export function withMusicClip(value, { start = null, end = null } = {}, { format = null } = {}) {
  const parsed = parseMusic(value)
  if (!parsed) return value
  const trimmed = value.trim()
  const marker = '/video/upload/'
  const head = trimmed.slice(0, trimmed.indexOf(marker) + marker.length)
  const segments = trimmed.slice(head.length).split('/')
  const count = parsed.transformations.length
  const kept = segments.slice(0, count).filter((part) => !CLIP.test(part))
  const clip = [start > 0 ? `so_${seconds(start)}` : '', end > 0 ? `eo_${seconds(end)}` : ''].filter(Boolean).join(',')
  let tail = segments.slice(count).join('/')
  if (format) {
    const [path, query = ''] = tail.split(/(?=[?#])/)
    const last = path.slice(path.lastIndexOf('/') + 1)
    tail = `${last.includes('.') ? path.slice(0, path.lastIndexOf('.')) : path}.${format}${query}`
  }
  return `${head}${[...kept, clip].filter(Boolean).map((part) => `${part}/`).join('')}${tail}`
}

/** A video's sound as an MP3 address (keeping any trim). */
export function audioFromVideo(value) {
  return withMusicClip(value, musicClip(value), { format: 'mp3' })
}

// ---- Pages that are not music files ----------------------------------------------------------------

/**
 * Sites whose links open a page (a player, a post), not a music file. A browser's audio player cannot
 * play them, and they offer no player that other websites may use for a song, so guests would hear
 * nothing. (YouTube videos are different: the invitation shows YouTube's own player; see youTube.js.)
 */
const MUSIC_PAGE_SITES = [
  { name: 'Spotify', hosts: ['spotify.com', 'spotify.link'] },
  { name: 'Instagram', hosts: ['instagram.com'] },
  { name: 'Facebook', hosts: ['facebook.com', 'fb.watch'] },
  { name: 'JioSaavn', hosts: ['jiosaavn.com', 'saavn.com'] },
  { name: 'Gaana', hosts: ['gaana.com'] },
  { name: 'Wynk', hosts: ['wynk.in'] },
  { name: 'SoundCloud', hosts: ['soundcloud.com'] },
  { name: 'Apple Music', hosts: ['music.apple.com'] },
  { name: 'Amazon Music', hosts: ['music.amazon.com', 'music.amazon.in'] },
  { name: 'Hungama', hosts: ['hungama.com'] },
]

const ADVICE = 'Upload the song as an MP3 or M4A file, use the sound of the couple’s own video, or paste a YouTube video link.'

/**
 * Why guests would not hear this music address (a JioSaavn page, say), or "" when it should play.
 * A warning for staff: such addresses are still saved.
 */
export function musicPageProblem(value) {
  if (typeof value !== 'string') return ''
  if (isYouTubeAddress(value)) {
    return youTubeVideo(value) ? '' : `This YouTube address is not a single video, so guests will not hear it. Open the song’s video on YouTube and copy its link (Share → Copy link).`
  }
  let hostname
  try {
    hostname = new URL(value.trim()).hostname.toLowerCase()
  } catch {
    return ''
  }
  const site = MUSIC_PAGE_SITES.find(({ hosts }) => hosts.some((host) => hostname === host || hostname.endsWith(`.${host}`)))
  if (!site) return ''
  return `This is a ${site.name} page, not a music file, and ${site.name} has no player that other websites can use, so guests will not hear it. ${ADVICE}`
}
