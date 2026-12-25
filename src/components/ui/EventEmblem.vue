<script setup>
import { useId } from 'vue'

/**
 * The emblem at the top of an invitation that has no Ganesha blessing: balloons and a star for a
 * birthday, a kalash for a housewarming, a temple bell, a lotus for other occasions, a pair of
 * garlands for a wedding. A sunburst halo sits behind it, animated like Ganesha's halo
 * (`data-ganesha-halo`, `data-ganesha-figure`).
 */
defineProps({
  type: { type: String, default: 'special' },
  /** Accessible name; the emblem is decorative when empty. */
  label: { type: String, default: '' },
})

const uid = useId()
const ids = { gold: `emblem-gold-${uid}`, halo: `emblem-halo-${uid}` }
const RAYS = Array.from({ length: 24 }, (_, i) => i * 15)
const LOTUS = [-60, -30, 0, 30, 60]
</script>

<template>
  <svg
    viewBox="0 0 200 192"
    :role="label ? 'img' : undefined"
    :aria-label="label || undefined"
    :aria-hidden="label ? undefined : 'true'"
    focusable="false"
  >
    <defs>
      <linearGradient :id="ids.gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#f3dc9b" />
        <stop offset=".45" stop-color="#d4af5f" />
        <stop offset="1" stop-color="#9a6f2a" />
      </linearGradient>
      <radialGradient :id="ids.halo" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="#fffaf0" />
        <stop offset=".7" stop-color="#f1e3bc" stop-opacity=".5" />
        <stop offset="1" stop-color="#f1e3bc" stop-opacity="0" />
      </radialGradient>
    </defs>

    <g data-ganesha-halo>
      <circle cx="100" cy="96" r="88" :fill="`url(#${ids.halo})`" />
      <g stroke="#d4af5f" stroke-opacity=".55" stroke-width="1.2">
        <path v-for="angle in RAYS" :key="angle" d="M100 30V16" :transform="`rotate(${angle} 100 96)`" />
      </g>
      <circle cx="100" cy="96" r="64" fill="none" stroke="#d4af5f" stroke-opacity=".6" stroke-dasharray="2 4" />
    </g>

    <g data-ganesha-figure>
      <!-- Birthday: balloons and a star -->
      <template v-if="type === 'birthday'">
        <g fill="none" stroke="#9a6f2a" stroke-width="1">
          <path d="M78 98C80 120 96 134 100 156M122 92C120 118 104 134 100 156M100 86V156" />
        </g>
        <ellipse cx="78" cy="78" rx="20" ry="24" fill="#ff5d8f" />
        <ellipse cx="122" cy="72" rx="20" ry="24" fill="#3ec1d3" />
        <ellipse cx="100" cy="62" rx="21" ry="25" fill="#ffc93c" />
        <g fill="#fff" fill-opacity=".55">
          <ellipse cx="71" cy="68" rx="5" ry="7" />
          <ellipse cx="115" cy="62" rx="5" ry="7" />
          <ellipse cx="93" cy="51" rx="5" ry="7" />
        </g>
        <path d="M100 140l4.5 9 10 1.4-7.3 7 1.8 10-9-4.8-9 4.8 1.8-10-7.3-7 10-1.4z" :fill="`url(#${ids.gold})`" stroke="#9a6f2a" stroke-width=".8" />
      </template>

      <!-- Housewarming: purna kumbham -->
      <template v-else-if="type === 'housewarming'">
        <path
          v-for="angle in LOTUS"
          :key="angle"
          d="M0 0C8-10 8-24 0-36C-8-24-8-10 0 0z"
          :transform="`translate(100 92) rotate(${angle})`"
          fill="#4d7a2f"
          stroke="#2f5219"
        />
        <circle cx="100" cy="70" r="14" fill="#7a4a22" stroke="#4e2c10" />
        <ellipse cx="100" cy="92" rx="20" ry="4.5" :fill="`url(#${ids.gold})`" />
        <path d="M86 96C64 104 64 150 90 158h20c26-8 26-54 4-62z" :fill="`url(#${ids.gold})`" stroke="#9a6f2a" />
        <path d="M72 124h56" stroke="#b3121f" stroke-width="3" />
        <path d="M90 158l-5 9h30l-5-9z" :fill="`url(#${ids.gold})`" />
      </template>

      <!-- Temple: a bell -->
      <template v-else-if="type === 'temple'">
        <path d="M100 36v14" stroke="#9a6f2a" stroke-width="3" />
        <circle cx="100" cy="34" r="6" fill="none" stroke="#9a6f2a" stroke-width="3" />
        <path d="M100 50c-24 0-34 22-34 52 0 16-6 26-14 32h96c-8-6-14-16-14-32 0-30-10-52-34-52z" :fill="`url(#${ids.gold})`" stroke="#7a5520" />
        <path d="M54 134h92" stroke="#7a5520" stroke-width="2" />
        <circle cx="100" cy="146" r="9" :fill="`url(#${ids.gold})`" stroke="#7a5520" />
        <path d="M78 96c3-18 10-28 20-32" fill="none" stroke="#fffaf0" stroke-opacity=".7" stroke-width="2" />
      </template>

      <!-- Wedding without a blessing: two garlands -->
      <template v-else-if="type === 'wedding'">
        <circle cx="82" cy="98" r="30" fill="none" stroke="#f28c0f" stroke-width="9" stroke-dasharray="3 2" />
        <circle cx="118" cy="98" r="30" fill="none" stroke="#f7c21b" stroke-width="9" stroke-dasharray="3 2" />
        <circle cx="100" cy="134" r="6" fill="#c0262d" />
      </template>

      <!-- Other occasions: a lotus -->
      <template v-else>
        <path
          v-for="angle in LOTUS"
          :key="angle"
          d="M0 0C14-14 14-36 0-52C-14-36-14-14 0 0z"
          :transform="`translate(100 136) rotate(${angle * 0.9})`"
          fill="#f6c9d2"
          stroke="#c76a7d"
          stroke-width="1.2"
        />
        <path d="M58 138c20 10 64 10 84 0" fill="none" stroke="#4d7a2f" stroke-width="3" />
        <circle cx="100" cy="112" r="7" :fill="`url(#${ids.gold})`" />
      </template>
    </g>
  </svg>
</template>
