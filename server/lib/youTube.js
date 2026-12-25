/**
 * YouTube song links. Shared by the guest page and the admin panel, so it uses no Node APIs.
 *
 * A YouTube video link plays as the invitation's background music, through YouTube's own player kept
 * out of sight (src/composables/useYouTubePlayer.js); the sound is never downloaded or copied.
 * Note: YouTube's rules for websites ask for a visible player of at least 200 × 200 pixels and forbid
 * background players, so YouTube could stop such videos playing on this site. The team chose this
 * knowingly (2026-12-21); an uploaded music file is the dependable choice.
 * https://developers.google.com/youtube/terms/required-minimum-functionality
 * https://developers.google.com/youtube/terms/developer-policies
 */

const YOUTUBE_HOSTS = ['youtube.com', 'youtu.be', 'youtube-nocookie.com']
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/

/** Is this address on YouTube (any page: a video, a channel, a playlist)? */
export function isYouTubeAddress(value) {
  const url = toUrl(value)
  return Boolean(url) && YOUTUBE_HOSTS.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`))
}

/**
 * The video a YouTube link points to, and where to start ("t=1m30s" in a shared link), or null for
 * anything else. Handles youtu.be/<id>, youtube.com/watch?v=<id> (also m. and music.), /shorts/<id>,
 * /live/<id> and /embed/<id>.
 * @returns {{ id: string, start: number } | null}
 */
export function youTubeVideo(value) {
  if (!isYouTubeAddress(value)) return null
  const url = toUrl(value)
  const [first, second] = url.pathname.split('/').filter(Boolean)
  let id = null
  if (url.hostname === 'youtu.be' || url.hostname.endsWith('.youtu.be')) id = first
  else if (first === 'watch') id = url.searchParams.get('v')
  else if (['shorts', 'live', 'embed', 'v'].includes(first)) id = second
  if (!id || !VIDEO_ID.test(id)) return null
  return { id, start: readStart(url.searchParams.get('t') ?? url.searchParams.get('start')) }
}

/**
 * YouTube's player for the video, in privacy-enhanced mode, inline on phones, starting where the link
 * says: the admin panel's preview of a YouTube song. Null for anything that is not a YouTube video.
 */
export function youTubeEmbedUrl(value) {
  const video = youTubeVideo(value)
  if (!video) return null
  const query = new URLSearchParams({ rel: '0', playsinline: '1' })
  if (video.start > 0) query.set('start', String(video.start))
  return `https://www.youtube-nocookie.com/embed/${video.id}?${query}`
}

function toUrl(value) {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value.trim())
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : null
  } catch {
    return null
  }
}

/** "90", "90s", "1m30s" or "1h2m3s" -> seconds. */
function readStart(value) {
  if (!value) return 0
  if (/^\d+$/.test(value)) return Number(value)
  const match = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(value)
  if (!match || !match[0]) return 0
  const [, hours = 0, minutes = 0, seconds = 0] = match
  return Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds)
}
