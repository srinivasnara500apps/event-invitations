<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import { useAudioPlayer } from '@/composables/useAudioPlayer'
import { useYouTubePlayer } from '@/composables/useYouTubePlayer'
import BaseIcon from '@/components/ui/BaseIcon.vue'

/**
 * Background music with a small floating play/pause + mute control.
 *
 * Reusable: give it a `src`, then call `start()` (via a template ref) from inside a user gesture.
 * The audio element lives as long as this component, so scrolling between sections never restarts it.
 * If the file is missing or cannot be decoded, the control hides itself instead of showing dead buttons.
 *
 * Given `youTube` ({ id, start }, for a YouTube song link) it plays that video's sound through YouTube's
 * player kept out of sight, with the same control (see useYouTubePlayer).
 */
const props = defineProps({
  src: { type: String, required: true },
  title: { type: String, default: 'Background music' },
  volume: { type: Number, default: 0.55 },
  /** A YouTube video ({ id, start }) to play instead of the `src` file. Fixed for the component's life. */
  youTube: { type: Object, default: null },
  fadeInSeconds: { type: Number, default: 2.5 },
  /** Show the floating control (e.g. only after the entrance doors open). */
  visible: { type: Boolean, default: true },
})

const playerOptions = { volume: props.volume, loop: true, fadeInSeconds: props.fadeInSeconds }
const player = props.youTube
  ? useYouTubePlayer(() => props.youTube, playerOptions)
  : useAudioPlayer(() => props.src, playerOptions)

const isAvailable = computed(() => player.status.value !== 'error')
const showHint = ref(false)
let hintTimer = 0

const stateLabel = computed(() => {
  if (!isAvailable.value) return 'error'
  return player.isPlaying.value ? 'playing' : 'paused'
})

function flashHint() {
  showHint.value = true
  clearTimeout(hintTimer)
  hintTimer = setTimeout(() => {
    showHint.value = false
  }, 6000)
}

/** Starts playback with a gentle fade-in. Call synchronously from a tap/click handler. */
async function start() {
  const started = await player.play({ fadeIn: true })
  // Some in-app browsers still refuse; invite the guest to tap the control instead.
  if (!started && isAvailable.value) flashHint()
  return started
}

function togglePlay() {
  showHint.value = false
  player.togglePlay()
}

onBeforeUnmount(() => clearTimeout(hintTimer))

defineExpose({ start, pause: player.pause })
</script>

<template>
  <Transition name="music-dock">
    <div
      v-if="visible && isAvailable"
      class="music-dock"
      role="group"
      :aria-label="title"
      :data-music-state="stateLabel"
    >
      <Transition name="music-hint">
        <p v-if="showHint" class="music-dock__hint">Tap to play music</p>
      </Transition>

      <button
        type="button"
        class="music-dock__button music-dock__button--main"
        :class="{ 'is-playing': player.isPlaying.value }"
        :aria-label="player.isPlaying.value ? 'Pause music' : 'Play music'"
        data-music-toggle
        @click="togglePlay"
      >
        <span class="music-dock__orbit" aria-hidden="true" />
        <BaseIcon :name="player.isPlaying.value ? 'pause' : 'play'" :size="18" />
      </button>

      <button
        type="button"
        class="music-dock__button"
        :aria-label="player.isMuted.value ? 'Unmute music' : 'Mute music'"
        data-music-mute
        @click="player.toggleMute()"
      >
        <BaseIcon :name="player.isMuted.value ? 'mute' : 'volume'" :size="18" />
      </button>
    </div>
  </Transition>
</template>

<style scoped>
.music-dock {
  position: fixed;
  right: max(0.9rem, env(safe-area-inset-right));
  bottom: max(0.9rem, env(safe-area-inset-bottom));
  z-index: 40;
  display: flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.3rem;
  border: 1px solid rgb(212 175 95 / 0.6);
  border-radius: 999px;
  background: color-mix(in srgb, var(--color-maroon-900) 88%, transparent);
  box-shadow: 0 10px 30px -10px color-mix(in srgb, var(--color-maroon-950) 75%, transparent);
  -webkit-backdrop-filter: blur(8px);
  backdrop-filter: blur(8px);
}

.music-dock__button {
  position: relative;
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 50%;
  color: var(--color-gold-200);
  transition:
    background-color 200ms,
    transform 200ms;
}

.music-dock__button:hover {
  background: rgb(212 175 95 / 0.15);
}

.music-dock__button:active {
  transform: scale(0.92);
}

.music-dock__button--main {
  background: linear-gradient(180deg, #c99a45, #9a6f2a);
  color: var(--color-maroon-900);
}

.music-dock__button--main:hover {
  background: linear-gradient(180deg, #d9b066, #a87a2c);
}

.music-dock__orbit {
  position: absolute;
  inset: -3px;
  border-radius: 50%;
  border: 1.5px dashed rgb(241 227 188 / 0.7);
  opacity: 0;
  transition: opacity 300ms;
}

.is-playing .music-dock__orbit {
  opacity: 1;
  animation: orbit 8s linear infinite;
}

@keyframes orbit {
  to {
    transform: rotate(360deg);
  }
}

.music-dock__hint {
  position: absolute;
  right: calc(100% + 0.5rem);
  white-space: nowrap;
  padding: 0.35rem 0.75rem;
  border-radius: 999px;
  background: var(--color-maroon-900);
  color: var(--color-gold-200);
  font-family: var(--font-display);
  font-size: 0.65rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.music-dock-enter-active,
.music-dock-leave-active,
.music-hint-enter-active,
.music-hint-leave-active {
  transition:
    opacity 400ms ease,
    transform 400ms var(--ease-ceremonial);
}

.music-dock-enter-from,
.music-dock-leave-to {
  opacity: 0;
  transform: translateY(12px) scale(0.9);
}

.music-hint-enter-from,
.music-hint-leave-to {
  opacity: 0;
  transform: translateX(8px);
}
</style>
