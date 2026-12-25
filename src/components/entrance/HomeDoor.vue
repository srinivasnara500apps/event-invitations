<script setup>
import { useId } from 'vue'

/**
 * Housewarming doors: one leaf of a new home's main door in honey teak. A brass kalash with mango
 * leaves and a coconut in the top panel, a carved creeper and a muggu flower below, turmeric and kumkum
 * marks on the top rail as on Gruhapravesam day, and a brass ring knocker. Shown inside DoorLeaf.
 */
const uid = useId()
const id = (name) => `home-door-${name}-${uid}`
const fill = (name) => `url(#${id(name)})`

const MARKS = [40, 75, 110]
const LEAVES = [-62, -32, 0, 32, 62]
const VINE_LEAVES = [
  { x: 68, y: 214, r: -40 },
  { x: 84, y: 236, r: 40 },
  { x: 66, y: 260, r: -40 },
  { x: 84, y: 284, r: 40 },
  { x: 67, y: 306, r: -40 },
]
const MUGGU_DOTS = Array.from({ length: 12 }, (_, i) => (i * 360) / 12)
</script>

<template>
  <svg viewBox="0 0 150 500" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient :id="id('wood')" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stop-color="#7d4a1e" />
        <stop offset=".25" stop-color="#b47634" />
        <stop offset=".6" stop-color="#c58a45" />
        <stop offset=".9" stop-color="#a5682c" />
        <stop offset="1" stop-color="#6f3f17" />
      </linearGradient>
      <linearGradient :id="id('panel')" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stop-color="#9a5f27" />
        <stop offset="1" stop-color="#7f4b1c" />
      </linearGradient>
      <radialGradient :id="id('brass')" cx=".35" cy=".3" r=".75">
        <stop offset="0" stop-color="#fff4c8" />
        <stop offset=".3" stop-color="#e6bf62" />
        <stop offset=".75" stop-color="#a97b2d" />
        <stop offset="1" stop-color="#6b4915" />
      </radialGradient>
      <linearGradient :id="id('edge')" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stop-color="#000" stop-opacity="0" />
        <stop offset="1" stop-color="#000" stop-opacity=".4" />
      </linearGradient>
    </defs>

    <!-- Body -->
    <rect width="150" height="500" :fill="fill('wood')" />
    <g fill="none" stroke="#5a3311" stroke-opacity=".22" stroke-width=".8">
      <path d="M20 0C22 160 17 330 21 500M44 0C41 170 47 320 43 500M70 0C73 150 67 340 71 500M98 0C95 170 101 330 97 500M124 0C127 160 121 320 125 500" />
    </g>
    <rect x="3.5" y="3.5" width="143" height="493" fill="none" stroke="#4a2a0e" stroke-opacity=".7" stroke-width="3" />

    <!-- Turmeric and kumkum on the top rail -->
    <g v-for="x in MARKS" :key="x">
      <circle :cx="x" cy="17" r="5.5" fill="#f2b705" />
      <circle :cx="x" cy="17" r="2.3" fill="#b3121f" />
    </g>

    <!-- Top panel: purna kumbham -->
    <rect x="22" y="34" width="106" height="142" rx="3" :fill="fill('panel')" stroke="#4a2a0e" stroke-width="2.5" />
    <rect x="27" y="39" width="96" height="132" rx="2" fill="none" stroke="#e4c27a" stroke-opacity=".55" />
    <g transform="translate(75 0)">
      <path
        v-for="angle in LEAVES"
        :key="angle"
        d="M0 0C7-9 7-22 0-32C-7-22-7-9 0 0z"
        :transform="`translate(0 98) rotate(${angle})`"
        fill="#4d7a2f"
        stroke="#2f5219"
        stroke-width=".8"
      />
      <circle cy="80" r="11.5" fill="#7a4a22" stroke="#4e2c10" stroke-width=".8" />
      <path d="M-4-7c2 3 6 3 8 0" transform="translate(0 76)" fill="none" stroke="#a87444" stroke-width="1.2" />
      <path d="M-3 69l3-7 3 7" fill="#6f9a3f" />
      <ellipse cy="98" rx="16" ry="3.6" :fill="fill('brass')" stroke="#6b4915" stroke-width=".6" />
      <rect x="-11" y="98" width="22" height="7" :fill="fill('brass')" />
      <path d="M-14 105C-31 111-31 147-11 152H11C31 147 31 111 14 105z" :fill="fill('brass')" stroke="#6b4915" stroke-width=".8" />
      <path d="M-25 126H25" stroke="#b3121f" stroke-width="2.2" />
      <g fill="#b3121f">
        <circle cx="-14" cy="135" r="1.6" />
        <circle cy="137" r="1.9" />
        <circle cx="14" cy="135" r="1.6" />
      </g>
      <path d="M-11 152l-4 7h30l-4-7z" :fill="fill('brass')" stroke="#6b4915" stroke-width=".6" />
    </g>

    <!-- Middle panel: a creeper -->
    <rect x="22" y="192" width="106" height="138" rx="3" :fill="fill('panel')" stroke="#4a2a0e" stroke-width="2.5" />
    <rect x="27" y="197" width="96" height="128" rx="2" fill="none" stroke="#e4c27a" stroke-opacity=".55" />
    <path d="M75 202C58 222 92 242 75 262S58 302 75 322" fill="none" stroke="#e4c27a" stroke-opacity=".8" stroke-width="1.6" />
    <path
      v-for="(leaf, i) in VINE_LEAVES"
      :key="i"
      d="M0 0C4-5 4-12 0-16C-4-12-4-5 0 0z"
      :transform="`translate(${leaf.x} ${leaf.y}) rotate(${leaf.r})`"
      fill="#e4c27a"
      fill-opacity=".75"
    />

    <!-- Lower panel: a muggu flower -->
    <rect x="22" y="346" width="106" height="130" rx="3" :fill="fill('panel')" stroke="#4a2a0e" stroke-width="2.5" />
    <rect x="27" y="351" width="96" height="120" rx="2" fill="none" stroke="#e4c27a" stroke-opacity=".55" />
    <g transform="translate(75 411)">
      <path
        v-for="angle in [0, 90, 180, 270]"
        :key="angle"
        d="M0 0C9-8 9-20 0-28C-9-20-9-8 0 0z"
        :transform="`rotate(${angle})`"
        fill="none"
        stroke="#e4c27a"
        stroke-opacity=".8"
        stroke-width="1.3"
      />
      <circle
        v-for="angle in MUGGU_DOTS"
        :key="angle"
        cx="0"
        cy="-36"
        r="1.8"
        :transform="`rotate(${angle})`"
        fill="#fff6dc"
        fill-opacity=".8"
      />
      <circle r="4.5" :fill="fill('brass')" />
    </g>

    <!-- Brass corner studs -->
    <g :fill="fill('brass')">
      <circle v-for="y in [34, 176, 192, 330, 346, 476]" :key="`l${y}`" cx="22" :cy="y" r="3.2" />
      <circle v-for="y in [34, 176, 192, 330, 346, 476]" :key="`r${y}`" cx="128" :cy="y" r="3.2" />
    </g>

    <rect x="138" width="12" height="500" :fill="fill('edge')" />

    <!-- Brass ring knocker -->
    <g>
      <path d="M122 249l8 13-8 13-8-13z" :fill="fill('brass')" stroke="#5c3d10" stroke-width=".8" />
      <circle cx="122" cy="262" r="3.5" fill="#5c3d10" />
      <g data-door-ring>
        <circle cx="122" cy="281" r="13" fill="none" :stroke="fill('brass')" stroke-width="3.6" />
        <path d="M113 272a13 13 0 0 1 9-4" fill="none" stroke="#fff4c8" stroke-opacity=".7" stroke-width="1" />
      </g>
    </g>
  </svg>
</template>
