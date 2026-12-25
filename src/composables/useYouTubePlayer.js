import { onScopeDispose, readonly, ref, toValue, watch } from 'vue'

/**
 * Background music from a YouTube video, with the same interface as useAudioPlayer, so the floating
 * music control works unchanged: status, isPlaying, isMuted, error, play, pause, togglePlay,
 * toggleMute, setMuted.
 *
 * YouTube's own player (privacy-enhanced youtube-nocookie.com) is loaded out of sight and driven
 * through YouTube's IFrame Player API, which is loaded only for invitations whose song is a YouTube link.
 *
 * Note: YouTube's rules for websites ask for a visible player of at least 200 × 200 px; playing it
 * out of sight is against them, so YouTube could stop the video playing on this site. The team chose
 * this knowingly (2026-12-21); uploading the song as a file is the dependable choice.
 *
 * Like an audio file, the song may only start from a guest's tap: `play()` sends the command to
 * YouTube's player straight away, inside the tap, when the player is ready (it starts loading when
 * the invitation opens on screen, well before the guest taps). A browser that still refuses (guests
 * cannot tap the hidden player itself) gets status 'error' after MAX_REFUSED_STARTS, so the music
 * control hides itself, as it does for a music file that cannot play.
 */

const API_URL = 'https://www.youtube.com/iframe_api'
const API_TIMEOUT_MS = 20_000
/** How long `play()` waits for YouTube to report playing before it gives up and invites a tap. */
const START_TIMEOUT_MS = 8_000
/**
 * A start counts once the song has kept playing this long: some browsers let YouTube begin, then
 * stop it straight away (seen in Chrome's strictest autoplay setting).
 */
const CONFIRM_PLAYING_MS = 1_000
/** While YouTube is still buffering, `play()` keeps waiting, up to this long in all. */
const BUFFERING_LIMIT_MS = 30_000
/**
 * Refused starts (the browser blocked them, or nothing happened) before the song is given up on this
 * browser. The first is the tap that opens the invitation; the second, the guest's tap on the music
 * button. After that the button hides itself rather than stay on screen doing nothing.
 */
const MAX_REFUSED_STARTS = 2
const FADE_STEP_MS = 100
const State = { UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 }

let apiPromise = null

/** Loads YouTube's IFrame Player API once per page. */
function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (apiPromise) return apiPromise
  apiPromise = new Promise((resolve, reject) => {
    const previousCallback = window.onYouTubeIframeAPIReady
    const fail = (message) => {
      clearTimeout(timer)
      apiPromise = null
      reject(new Error(message))
    }
    const timer = setTimeout(() => fail('YouTube’s player took too long to load.'), API_TIMEOUT_MS)
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timer)
      if (typeof previousCallback === 'function') previousCallback()
      resolve(window.YT)
    }
    const script = document.createElement('script')
    script.src = API_URL
    script.async = true
    script.onerror = () => fail('YouTube’s player could not be loaded.')
    document.head.append(script)
  })
  return apiPromise
}

const toVolume = (value) => Math.round(Math.min(1, Math.max(0, Number(value) || 0)) * 100)

/**
 * @param videoSource a getter or ref giving `{ id, start }` (see youTubeVideo in server/lib/youTube.js)
 */
export function useYouTubePlayer(videoSource, { volume = 0.6, loop = true, fadeInSeconds = 0, pauseWhenHidden = true } = {}) {
  /** 'idle' | 'loading' | 'ready' | 'error' */
  const status = ref('idle')
  const isPlaying = ref(false)
  const isMuted = ref(false)
  const error = ref(null)

  const targetVolume = toVolume(volume)
  let video = null
  let player = null
  let host = null
  let ready = false
  let generation = 0
  /** play() was called before YouTube's player was ready. */
  let playWhenReady = false
  let fadeWhenPlaying = false
  let fadeTimer = 0
  let resumeWhenVisible = false
  /** The promise play() returned, until YouTube reports playing or refuses. */
  let pendingStart = null
  let confirmTimer = 0
  let refusedStarts = 0

  function settleStart(started) {
    clearTimeout(confirmTimer)
    confirmTimer = 0
    if (!pendingStart) return
    const { resolve, timer } = pendingStart
    pendingStart = null
    clearTimeout(timer)
    resolve(started)
  }

  /** The browser refused to start the song (or nothing happened): invite a tap, or give up. */
  function startRefused(reason) {
    if (!pendingStart) return
    isPlaying.value = false
    cancelFade()
    fadeWhenPlaying = false
    if (player && ready) player.setVolume(targetVolume)
    refusedStarts += 1
    console.warn(`[music] ${reason}`)
    if (refusedStarts >= MAX_REFUSED_STARTS) {
      status.value = 'error'
      error.value = new Error('This browser does not let the YouTube song play here.')
      console.warn('[music]', error.value.message)
    }
    // Never let a late start play with no control on screen.
    if (player && ready) player.pauseVideo()
    settleStart(false)
  }

  function armStartTimer(startedAt) {
    return setTimeout(() => {
      if (!pendingStart) return
      // Still fetching the song on a slow connection: not a refusal, keep waiting a while.
      const buffering = ready && player.getPlayerState?.() === State.BUFFERING
      if (buffering && Date.now() - startedAt < BUFFERING_LIMIT_MS) {
        pendingStart.timer = armStartTimer(startedAt)
        return
      }
      startRefused('The YouTube song did not start.')
    }, START_TIMEOUT_MS)
  }

  function cancelFade() {
    clearInterval(fadeTimer)
    fadeTimer = 0
  }

  function fadeIn() {
    cancelFade()
    const startedAt = performance.now()
    fadeTimer = setInterval(() => {
      if (!player) return cancelFade()
      const progress = Math.min(1, (performance.now() - startedAt) / (fadeInSeconds * 1000))
      player.setVolume(Math.round(targetVolume * progress))
      if (progress >= 1) cancelFade()
    }, FADE_STEP_MS)
  }

  function onReady() {
    ready = true
    status.value = 'ready'
    player.setVolume(targetVolume)
    if (isMuted.value) player.mute()
    // Keep YouTube's player out of the keyboard order and away from screen readers.
    const frame = player.getIframe?.()
    if (frame) {
      frame.tabIndex = -1
      frame.setAttribute('aria-hidden', 'true')
    }
    if (playWhenReady) {
      playWhenReady = false
      startPlayback()
    }
  }

  function onStateChange({ data }) {
    if (data === State.PLAYING && status.value === 'error') {
      // Given up on (the control is gone): a late start must not play with nothing to stop it.
      player.pauseVideo()
    } else if (data === State.PLAYING) {
      isPlaying.value = true
      if (fadeWhenPlaying) {
        fadeWhenPlaying = false
        fadeIn()
      }
      if (pendingStart && !confirmTimer) {
        clearTimeout(pendingStart.timer)
        confirmTimer = setTimeout(() => {
          confirmTimer = 0
          refusedStarts = 0
          settleStart(true)
        }, CONFIRM_PLAYING_MS)
      }
    } else if (confirmTimer && (data === State.PAUSED || data === State.UNSTARTED || data === State.CUED)) {
      // Stopped by the browser straight after starting (the guest's own pause settles first).
      clearTimeout(confirmTimer)
      confirmTimer = 0
      startRefused('The browser stopped the YouTube song as it started.')
    } else if (data === State.ENDED && loop && video) {
      // Repeat from where the link starts (a "t=" in the shared link), like a looping audio file.
      player.seekTo(video.start || 0, true)
      player.playVideo()
    } else if (data !== State.BUFFERING) {
      isPlaying.value = false
    }
  }

  function onError({ data }) {
    status.value = 'error'
    isPlaying.value = false
    // 101 and 150: the video's owner does not allow it on other websites; 100: removed or private.
    error.value = new Error(`The YouTube song cannot be played here (YouTube error ${data}).`)
    console.warn('[music]', error.value.message)
    settleStart(false)
  }

  function onAutoplayBlocked() {
    startRefused('The browser blocked the YouTube song.')
  }

  function startPlayback() {
    player.setVolume(fadeWhenPlaying ? 0 : targetVolume)
    player.playVideo()
  }

  function teardown() {
    generation += 1
    cancelFade()
    settleStart(false)
    playWhenReady = false
    ready = false
    try {
      player?.destroy()
    } catch {
      // The player may already be gone with its frame.
    }
    player = null
    host?.remove()
    host = null
    isPlaying.value = false
  }

  async function load(next) {
    teardown()
    video = next?.id ? next : null
    error.value = null
    if (!video) {
      status.value = 'idle'
      return
    }
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      status.value = 'error'
      return
    }
    status.value = 'loading'
    const run = generation
    let YT
    try {
      YT = await loadYouTubeApi()
    } catch (err) {
      if (run !== generation) return
      status.value = 'error'
      error.value = err
      console.warn('[music]', err.message)
      settleStart(false)
      return
    }
    if (run !== generation) return

    // Out of sight but on the page, so browsers do not suspend it as an off-screen frame.
    host = document.createElement('div')
    host.setAttribute('aria-hidden', 'true')
    host.dataset.youtubeMusic = ''
    Object.assign(host.style, {
      position: 'fixed',
      left: '0',
      bottom: '0',
      width: '200px',
      height: '200px',
      overflow: 'hidden',
      opacity: '0',
      pointerEvents: 'none',
      zIndex: '-1',
    })
    const target = document.createElement('div')
    host.append(target)
    document.body.append(host)

    player = new YT.Player(target, {
      host: 'https://www.youtube-nocookie.com',
      width: 200,
      height: 200,
      videoId: video.id,
      playerVars: {
        playsinline: 1, // never full screen on iPhones
        controls: 0,
        disablekb: 1,
        fs: 0,
        rel: 0,
        iv_load_policy: 3,
        origin: window.location.origin,
        ...(video.start > 0 ? { start: video.start } : {}),
      },
      events: { onReady, onStateChange, onError, onAutoplayBlocked },
    })
  }

  /**
   * Starts (or resumes) the song. Resolves to true once YouTube reports it playing.
   * Call it synchronously inside the guest's tap: the command goes to YouTube's player before any await.
   */
  function play({ fadeIn: wantFade = false } = {}) {
    if (!video || status.value === 'error') return Promise.resolve(false)
    if (isPlaying.value) return Promise.resolve(true)
    resumeWhenVisible = false
    cancelFade()
    fadeWhenPlaying = wantFade && fadeInSeconds > 0
    if (!pendingStart) {
      let resolve
      const promise = new Promise((done) => (resolve = done))
      pendingStart = { promise, resolve, timer: armStartTimer(Date.now()) }
    }
    const { promise } = pendingStart
    if (ready) startPlayback()
    else playWhenReady = true
    return promise
  }

  function pause() {
    resumeWhenVisible = false
    playWhenReady = false
    fadeWhenPlaying = false
    cancelFade()
    settleStart(false)
    if (ready) {
      player.setVolume(targetVolume)
      player.pauseVideo()
    }
    isPlaying.value = false
  }

  function togglePlay() {
    return isPlaying.value ? pause() : play()
  }

  function setMuted(muted) {
    isMuted.value = Boolean(muted)
    if (!ready) return
    if (isMuted.value) player.mute()
    else player.unMute()
  }

  function toggleMute() {
    setMuted(!isMuted.value)
  }

  function onVisibilityChange() {
    if (!ready) return
    if (document.hidden) {
      if (isPlaying.value) {
        resumeWhenVisible = true
        player.pauseVideo()
      }
    } else if (resumeWhenVisible) {
      resumeWhenVisible = false
      player.playVideo()
    }
  }

  if (pauseWhenHidden && typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibilityChange)
  }

  watch(() => toValue(videoSource), load, { immediate: true })

  onScopeDispose(() => {
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibilityChange)
    teardown()
  })

  return {
    status: readonly(status),
    isPlaying: readonly(isPlaying),
    isMuted: readonly(isMuted),
    error: readonly(error),
    play,
    pause,
    togglePlay,
    toggleMute,
    setMuted,
  }
}
