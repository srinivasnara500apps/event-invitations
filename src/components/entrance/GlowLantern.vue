<script setup>
import { useId } from 'vue'

/** A gold lantern with a warm candle glow, set beside the doors. The glow flickers with CSS only. */
const uid = useId()
const gold = `lantern-gold-${uid}`
const light = `lantern-light-${uid}`
</script>

<template>
  <div class="lantern" aria-hidden="true">
    <span class="lantern__glow" />
    <svg viewBox="0 0 40 64" class="lantern__art" focusable="false">
      <defs>
        <linearGradient :id="gold" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stop-color="#8a6224" />
          <stop offset=".4" stop-color="#f3dc9b" />
          <stop offset="1" stop-color="#8a6224" />
        </linearGradient>
        <radialGradient :id="light" cx=".5" cy=".6" r=".6">
          <stop offset="0" stop-color="#fffbe6" />
          <stop offset=".5" stop-color="#ffd98a" />
          <stop offset="1" stop-color="#f0a84a" />
        </radialGradient>
      </defs>
      <circle cx="20" cy="5" r="3.5" fill="none" :stroke="`url(#${gold})`" stroke-width="1.6" />
      <path d="M10 14h20l-3-5H13z" :fill="`url(#${gold})`" />
      <rect x="10" y="14" width="20" height="38" rx="2" :fill="`url(#${light})`" />
      <path d="M10 14v38M30 14v38M20 14v38" :stroke="`url(#${gold})`" stroke-width="1.6" />
      <path d="M12 33h16" stroke="#c99a45" stroke-opacity=".6" />
      <path class="lantern__flame" d="M20 30c3 3.4 3.4 6 0 9-3.4-3-3-5.6 0-9z" fill="#fff6d0" />
      <path d="M7 52h26l-2 5H9z" :fill="`url(#${gold})`" />
      <rect x="11" y="57" width="18" height="3" rx="1" :fill="`url(#${gold})`" />
    </svg>
  </div>
</template>

<style scoped>
.lantern {
  position: relative;
  width: clamp(26px, 7.6vw, 36px);
  aspect-ratio: 40 / 64;
}

.lantern__glow {
  position: absolute;
  inset: -70% -120% -30%;
  border-radius: 50%;
  background: radial-gradient(circle at 50% 50%, rgb(255 205 120 / 0.45), rgb(255 170 70 / 0.1) 45%, transparent 70%);
  animation: lantern-glow 3s ease-in-out infinite;
  pointer-events: none;
}

.lantern__art {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
}

.lantern__flame {
  transform-box: fill-box;
  transform-origin: 50% 100%;
  animation: lantern-flicker 1.7s ease-in-out infinite;
}

@keyframes lantern-glow {
  0%,
  100% {
    opacity: 0.8;
  }
  50% {
    opacity: 1;
  }
}

@keyframes lantern-flicker {
  0%,
  100% {
    transform: scale(1, 1);
  }
  50% {
    transform: scale(0.92, 1.08);
  }
}
</style>
