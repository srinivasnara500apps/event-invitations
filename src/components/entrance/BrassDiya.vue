<script setup>
import { useId } from 'vue'

/** A lit brass deepam. The flame flickers with CSS only (disabled for reduced motion). */
const uid = useId()
const brass = `diya-brass-${uid}`
const flame = `diya-flame-${uid}`
</script>

<template>
  <div class="diya" aria-hidden="true">
    <span class="diya__glow" />
    <svg viewBox="0 0 48 48" class="diya__art" focusable="false">
      <defs>
        <linearGradient :id="brass" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stop-color="#f6d98a" />
          <stop offset=".5" stop-color="#c3912f" />
          <stop offset="1" stop-color="#6b4915" />
        </linearGradient>
        <radialGradient :id="flame" cx=".5" cy=".75" r=".7">
          <stop offset="0" stop-color="#fffbe6" />
          <stop offset=".45" stop-color="#ffd25a" />
          <stop offset="1" stop-color="#ff7a1a" stop-opacity=".9" />
        </radialGradient>
      </defs>
      <g class="diya__flame">
        <path d="M24 6c5 6 6 11 0 17-6-6-5-11 0-17z" :fill="`url(#${flame})`" />
        <path d="M24 13c2 3 2.4 5.5 0 8.5-2.4-3-2-5.5 0-8.5z" fill="#fffdf2" opacity=".85" />
      </g>
      <path d="M23.2 23h1.6v3h-1.6z" fill="#3b2416" />
      <path d="M5 26c3 9 35 9 38 0-6-2.6-32-2.6-38 0z" :fill="`url(#${brass})`" />
      <path d="M8 26.5c4 1.8 28 1.8 32 0" fill="none" stroke="#fff4c8" stroke-opacity=".6" stroke-width=".8" />
      <path d="M19 33.5h10l3 6H16z" :fill="`url(#${brass})`" />
      <path d="M13 40h22a2 2 0 0 1 0 3H13a2 2 0 0 1 0-3z" :fill="`url(#${brass})`" />
    </svg>
  </div>
</template>

<style scoped>
.diya {
  position: relative;
  width: clamp(34px, 10vw, 48px);
  aspect-ratio: 1;
}

.diya__glow {
  position: absolute;
  inset: -90% -90% -40%;
  border-radius: 50%;
  background: radial-gradient(circle at 50% 40%, rgb(255 190 90 / 0.5), rgb(255 150 50 / 0.12) 45%, transparent 70%);
  animation: diya-glow 3.2s ease-in-out infinite;
  pointer-events: none;
}

.diya__art {
  position: relative;
  width: 100%;
  height: 100%;
}

.diya__flame {
  transform-box: fill-box;
  transform-origin: 50% 100%;
  animation: diya-flicker 1.6s ease-in-out infinite;
}

@keyframes diya-flicker {
  0%,
  100% {
    transform: scale(1, 1) rotate(0deg);
  }
  25% {
    transform: scale(0.94, 1.06) rotate(-2deg);
  }
  50% {
    transform: scale(1.04, 0.95) rotate(1.5deg);
  }
  75% {
    transform: scale(0.97, 1.04) rotate(-1deg);
  }
}

@keyframes diya-glow {
  0%,
  100% {
    opacity: 0.85;
  }
  50% {
    opacity: 1;
  }
}
</style>
