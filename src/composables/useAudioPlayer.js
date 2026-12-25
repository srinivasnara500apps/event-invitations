import { onScopeDispose, readonly, ref, toValue, watch } from 'vue'

const clampVolume = (value) => Math.min(1, Math.max(0, Number(value) || 0))

/**
 * Thin reactive wrapper around a single HTMLAudioElement.
 *
 * - One element per player, created once per source: scrolling or re-rendering never restarts it.
 * - `play()` must be called from a user gesture (tap / click); browsers block audible autoplay.
 * - Pauses while the page is hidden (e.g. the guest switches back to WhatsApp) and resumes on return.
 * - Releases the element and all listeners when the owning component unmounts.
 *
 * Note: iOS Safari ignores `audio.volume` (always 1), so fades are a progressive enhancement;
 * mute uses `audio.muted`, which iOS does honour.
 */
export function useAudioPlayer(srcSource, { volume = 0.6, loop = true, fadeInSeconds = 0, pauseWhenHidden = true } = {}) {
  /** 'idle' | 'loading' | 'ready' | 'error' */
  const status = ref('idle')
  const isPlaying = ref(false)
  const isMuted = ref(false)
  const error = ref(null)

  const targetVolume = clampVolume(volume)
  let audio = null
  let fadeFrame = 0
  let resumeWhenVisible = false

  const onPlaying = () => {
    isPlaying.value = true
  }
  const onPause = () => {
    isPlaying.value = false
  }
  const onReady = () => {
    if (status.value !== 'error') status.value = 'ready'
  }
  const onError = () => {
    const mediaError = audio?.error
    status.value = 'error'
    isPlaying.value = false
    error.value = new Error(`Background music could not be loaded${mediaError ? ` (code ${mediaError.code})` : ''}.`)
    console.warn('[music]', error.value.message)
  }

  function cancelFade() {
    if (fadeFrame) cancelAnimationFrame(fadeFrame)
    fadeFrame = 0
  }

  function fadeTo(to, seconds) {
    cancelFade()
    if (!audio) return
    const from = audio.volume
    const startedAt = performance.now()
    const step = (now) => {
      if (!audio) return
      const progress = Math.min(1, (now - startedAt) / (seconds * 1000))
      audio.volume = clampVolume(from + (to - from) * progress)
      fadeFrame = progress < 1 ? requestAnimationFrame(step) : 0
    }
    fadeFrame = requestAnimationFrame(step)
  }

  function teardown() {
    cancelFade()
    if (!audio) return
    audio.pause()
    audio.removeEventListener('playing', onPlaying)
    audio.removeEventListener('pause', onPause)
    audio.removeEventListener('ended', onPause)
    audio.removeEventListener('canplay', onReady)
    audio.removeEventListener('error', onError)
    audio.removeAttribute('src')
    audio.load() // releases the network connection and decoder
    audio = null
    isPlaying.value = false
  }

  function load(src) {
    teardown()
    error.value = null
    if (!src || typeof Audio === 'undefined') {
      status.value = src ? 'error' : 'idle'
      return
    }
    audio = new Audio()
    audio.loop = loop
    audio.preload = 'auto'
    audio.volume = targetVolume
    audio.muted = isMuted.value
    audio.addEventListener('playing', onPlaying)
    audio.addEventListener('pause', onPause)
    audio.addEventListener('ended', onPause)
    audio.addEventListener('canplay', onReady)
    audio.addEventListener('error', onError)
    status.value = 'loading'
    audio.src = src
  }

  /**
   * Starts (or resumes) playback. Resolves to true when audio is actually playing.
   * Keep the call synchronous inside the gesture handler: `audio.play()` is invoked before any await.
   */
  async function play({ fadeIn = false } = {}) {
    if (!audio || status.value === 'error') return false
    resumeWhenVisible = false
    cancelFade()
    const shouldFade = fadeIn && fadeInSeconds > 0
    audio.volume = shouldFade ? 0 : targetVolume

    try {
      await audio.play()
      if (shouldFade) fadeTo(targetVolume, fadeInSeconds)
      return true
    } catch (err) {
      if (audio) audio.volume = targetVolume
      // AbortError just means a pause() interrupted the pending play(); anything else is worth surfacing.
      if (err?.name !== 'AbortError') {
        error.value = err
        console.warn('[music] Playback was blocked or failed:', err?.name || err)
      }
      return false
    }
  }

  function pause() {
    resumeWhenVisible = false
    cancelFade()
    audio?.pause()
  }

  function togglePlay() {
    return isPlaying.value ? pause() : play()
  }

  function setMuted(muted) {
    isMuted.value = Boolean(muted)
    if (audio) audio.muted = isMuted.value
  }

  function toggleMute() {
    setMuted(!isMuted.value)
  }

  function onVisibilityChange() {
    if (!audio) return
    if (document.hidden) {
      if (!audio.paused) {
        resumeWhenVisible = true
        audio.pause()
      }
    } else if (resumeWhenVisible) {
      resumeWhenVisible = false
      audio.play().catch(() => {})
    }
  }

  if (pauseWhenHidden && typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibilityChange)
  }

  watch(() => toValue(srcSource), load, { immediate: true })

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
