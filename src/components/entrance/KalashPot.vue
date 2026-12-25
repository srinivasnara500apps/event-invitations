<script setup>
import { useId } from 'vue'

/** A purna kumbham: a brass pot with mango leaves and a coconut, set at the door for Gruhapravesam. */
const uid = useId()
const brass = `kalash-brass-${uid}`
const LEAVES = [-58, -28, 0, 28, 58]
</script>

<template>
  <div class="kalash" aria-hidden="true">
    <span class="kalash__glow" />
    <svg viewBox="0 0 60 64" class="kalash__art" focusable="false">
      <defs>
        <linearGradient :id="brass" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stop-color="#8a6020" />
          <stop offset=".35" stop-color="#f3d27c" />
          <stop offset=".6" stop-color="#d1a243" />
          <stop offset="1" stop-color="#7a5418" />
        </linearGradient>
      </defs>
      <path
        v-for="angle in LEAVES"
        :key="angle"
        d="M0 0C4-5 4-12 0-18C-4-12-4-5 0 0z"
        :transform="`translate(30 24) rotate(${angle})`"
        fill="#4d7a2f"
        stroke="#2f5219"
        stroke-width=".6"
      />
      <circle cx="30" cy="14" r="7" fill="#7a4a22" stroke="#4e2c10" stroke-width=".6" />
      <path d="M28 7.5l2-4 2 4" fill="#6f9a3f" />
      <ellipse cx="30" cy="24" rx="9" ry="2.2" :fill="`url(#${brass})`" />
      <rect x="24" y="24" width="12" height="4" :fill="`url(#${brass})`" />
      <path d="M22 28C10 32 10 54 24 57h12c14-3 14-25 2-29z" :fill="`url(#${brass})`" stroke="#6b4915" stroke-width=".6" />
      <path d="M15 41h30" stroke="#b3121f" stroke-width="1.6" />
      <circle cx="30" cy="47" r="1.6" fill="#b3121f" />
      <path d="M24 57l-3 4h18l-3-4z" :fill="`url(#${brass})`" />
    </svg>
  </div>
</template>

<style scoped>
.kalash {
  position: relative;
  width: clamp(36px, 10.5vw, 52px);
  aspect-ratio: 60 / 64;
}

.kalash__glow {
  position: absolute;
  inset: -40% -60% -20%;
  border-radius: 50%;
  background: radial-gradient(circle at 50% 60%, rgb(255 205 110 / 0.35), transparent 65%);
  pointer-events: none;
}

.kalash__art {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
}
</style>
