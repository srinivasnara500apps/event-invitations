<script setup>
import { useId } from 'vue'

/**
 * One leaf of a carved teak door (simha dwaram style): arched top panel with a lotus rosette,
 * a diamond centre panel, brass studs and a brass ring knocker.
 * The right leaf reuses the same artwork mirrored, so both leaves stay perfectly symmetrical.
 */
defineProps({
  side: {
    type: String,
    default: 'left',
    validator: (value) => ['left', 'right'].includes(value),
  },
})

const uid = useId()
const id = (name) => `door-${name}-${uid}`
const fill = (name) => `url(#${id(name)})`

const STILE_STUDS = [30, 70, 110, 150, 190, 230, 270, 310, 350, 390, 430, 470]
const RAIL_STUDS = [33, 54, 75, 96, 117]
const RAILS = [179, 337, 486]
const PETALS = [0, 45, 90, 135, 180, 225, 270, 315]
const GRAIN = [
  'M16 0C18 110 13 250 17 500',
  'M31 0C29 140 35 300 30 500',
  'M47 0C50 120 44 280 49 500',
  'M63 0C60 160 66 320 61 500',
  'M82 0C85 130 79 290 84 500',
  'M99 0C96 150 103 310 98 500',
  'M116 0C119 120 112 270 117 500',
  'M133 0C130 150 137 330 132 500',
]
</script>

<template>
  <div class="wooden-door" :class="`wooden-door--${side}`" :data-door="side">
    <svg
      viewBox="0 0 150 500"
      preserveAspectRatio="none"
      class="wooden-door__art"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient :id="id('wood')" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stop-color="#4a250f" />
          <stop offset=".2" stop-color="#7a4322" />
          <stop offset=".55" stop-color="#8d5029" />
          <stop offset=".85" stop-color="#6d3a1c" />
          <stop offset="1" stop-color="#3f1f0c" />
        </linearGradient>
        <linearGradient :id="id('panel')" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stop-color="#5f3216" />
          <stop offset="1" stop-color="#42210d" />
        </linearGradient>
        <radialGradient :id="id('brass')" cx=".35" cy=".3" r=".75">
          <stop offset="0" stop-color="#fff4c8" />
          <stop offset=".3" stop-color="#e6bf62" />
          <stop offset=".75" stop-color="#a97b2d" />
          <stop offset="1" stop-color="#6b4915" />
        </radialGradient>
        <linearGradient :id="id('edge')" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stop-color="#000" stop-opacity="0" />
          <stop offset="1" stop-color="#000" stop-opacity=".45" />
        </linearGradient>
      </defs>

      <!-- Body and grain -->
      <rect width="150" height="500" :fill="fill('wood')" />
      <g fill="none" stroke="#2e160a" stroke-opacity=".28" stroke-width=".8">
        <path v-for="(d, i) in GRAIN" :key="i" :d="d" />
      </g>
      <rect x="3.5" y="3.5" width="143" height="493" fill="none" stroke="#24110a" stroke-opacity=".7" stroke-width="3" />
      <rect x="9" y="9" width="132" height="482" fill="none" stroke="#d4af5f" stroke-opacity=".55" />

      <!-- Arched upper panel with lotus rosette -->
      <path
        d="M22 170V80c0-26 28-38 53-54 25 16 53 28 53 54v90z"
        :fill="fill('panel')"
        stroke="#24110a"
        stroke-width="2.5"
      />
      <path d="M27 165V82c0-23 25-34 48-49 23 15 48 26 48 49v83z" fill="none" stroke="#c99a45" stroke-opacity=".6" />
      <g transform="translate(75 110)">
        <circle r="29" fill="none" stroke="#c99a45" stroke-opacity=".45" stroke-dasharray="1.5 3" />
        <path
          v-for="angle in PETALS"
          :key="angle"
          d="M0-25C7.5-17 7.5-8 0 0c-7.5-8-7.5-17 0-25z"
          :transform="`rotate(${angle})`"
          fill="#b8893b"
          fill-opacity=".8"
          stroke="#5c3d10"
          stroke-width=".6"
        />
        <circle r="7" :fill="fill('brass')" stroke="#5c3d10" stroke-width=".6" />
      </g>

      <!-- Centre panel with carved diamond -->
      <rect x="22" y="188" width="106" height="140" :fill="fill('panel')" stroke="#24110a" stroke-width="2.5" />
      <rect x="27" y="193" width="96" height="130" fill="none" stroke="#c99a45" stroke-opacity=".6" />
      <path d="M75 203l38 55-38 55-38-55z" fill="none" stroke="#c99a45" stroke-opacity=".75" stroke-width="1.2" />
      <path d="M75 220l26 38-26 38-26-38z" fill="#7a4322" fill-opacity=".55" stroke="#c99a45" stroke-opacity=".45" />
      <g transform="translate(75 258)">
        <path
          v-for="angle in [0, 90, 180, 270]"
          :key="angle"
          d="M0-13C4-9 4-4 0 0c-4-4-4-9 0-13z"
          :transform="`rotate(${angle})`"
          fill="#c99a45"
          fill-opacity=".85"
        />
        <circle r="3.2" :fill="fill('brass')" />
      </g>

      <!-- Lower panel -->
      <rect x="22" y="346" width="106" height="130" :fill="fill('panel')" stroke="#24110a" stroke-width="2.5" />
      <rect x="27" y="351" width="96" height="120" fill="none" stroke="#c99a45" stroke-opacity=".6" />
      <g transform="translate(75 411)" fill="none" stroke="#c99a45" stroke-opacity=".7">
        <circle r="22" />
        <circle r="14" stroke-dasharray="2 3" />
        <path d="M-22 0h-18M22 0h18M0-22v-18M0 22v18" stroke-opacity=".5" />
        <circle r="4" :fill="fill('brass')" stroke="none" />
      </g>

      <!-- Brass studs -->
      <g :fill="fill('brass')" stroke="#4d3410" stroke-width=".4">
        <template v-for="y in STILE_STUDS" :key="`s-${y}`">
          <circle cx="15.5" :cy="y" r="3" />
          <circle cx="134.5" :cy="y" r="3" />
        </template>
        <template v-for="y in RAILS" :key="`r-${y}`">
          <circle v-for="x in RAIL_STUDS" :key="`${x}-${y}`" :cx="x" :cy="y" r="3" />
        </template>
      </g>

      <!-- Shadow along the meeting edge -->
      <rect x="138" width="12" height="500" :fill="fill('edge')" />

      <!-- Brass ring knocker -->
      <g>
        <circle cx="122" cy="262" r="11" :fill="fill('brass')" stroke="#5c3d10" stroke-width=".8" />
        <circle cx="122" cy="262" r="7.5" fill="none" stroke="#7a5520" stroke-width=".6" stroke-dasharray="1.2 1.6" />
        <circle cx="122" cy="262" r="3.5" fill="#5c3d10" />
        <g data-door-ring>
          <circle cx="122" cy="281" r="14" fill="none" :stroke="fill('brass')" stroke-width="4" />
          <path d="M112 272a14 14 0 0 1 10-5" fill="none" stroke="#fff4c8" stroke-opacity=".7" stroke-width="1" />
        </g>
      </g>
    </svg>
    <span class="wooden-door__shade" data-door-shade aria-hidden="true" />
  </div>
</template>

<style scoped>
.wooden-door {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 50%;
  will-change: transform;
  backface-visibility: visible;
  transform-style: preserve-3d;
}

.wooden-door--left {
  left: 0;
  transform-origin: 0% 50%;
}

.wooden-door--right {
  right: 0;
  transform-origin: 100% 50%;
}

.wooden-door__art {
  display: block;
  width: 100%;
  height: 100%;
}

.wooden-door--right .wooden-door__art {
  transform: scaleX(-1);
}

.wooden-door__shade {
  position: absolute;
  inset: 0;
  opacity: 0;
  /* Own layer: darkening the door must not re-rasterise the carved SVG beneath it. */
  will-change: opacity;
  pointer-events: none;
  background: linear-gradient(90deg, rgb(20 8 2 / 0.25), rgb(20 8 2 / 0.85));
}

.wooden-door--right .wooden-door__shade {
  background: linear-gradient(270deg, rgb(20 8 2 / 0.25), rgb(20 8 2 / 0.85));
}
</style>
