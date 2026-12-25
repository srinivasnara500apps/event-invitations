<script setup>
import { useId } from 'vue'

/**
 * Temple doors: one leaf of a heavy temple door in dark wood, bound with brass bands and studded
 * with rows of brass bosses, a brass plate with a lit deepam at the top and a large ring knocker.
 * Shown inside DoorLeaf.
 */
const uid = useId()
const id = (name) => `temple-door-${name}-${uid}`
const fill = (name) => `url(#${id(name)})`

const BANDS = [62, 184, 324, 446]
const COLUMNS = [30, 57, 84, 111]
const ROWS = [94, 123, 152, 214, 244, 274, 304, 354, 384, 414, 474]
// The knocker hangs around (122, 262), so the bosses beside it are left out.
const bosses = ROWS.flatMap((y) =>
  COLUMNS.filter((x) => !(x === 111 && y > 230 && y < 300)).map((x) => ({ x, y })),
)
</script>

<template>
  <svg viewBox="0 0 150 500" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient :id="id('wood')" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stop-color="#1e0f06" />
        <stop offset=".3" stop-color="#3b1f0d" />
        <stop offset=".6" stop-color="#45240f" />
        <stop offset="1" stop-color="#1c0d05" />
      </linearGradient>
      <linearGradient :id="id('band')" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stop-color="#f6dc8e" />
        <stop offset=".45" stop-color="#c8962f" />
        <stop offset="1" stop-color="#7a5418" />
      </linearGradient>
      <radialGradient :id="id('boss')" cx=".35" cy=".3" r=".8">
        <stop offset="0" stop-color="#fff6cf" />
        <stop offset=".3" stop-color="#eac168" />
        <stop offset=".7" stop-color="#a8792a" />
        <stop offset="1" stop-color="#5c3f10" />
      </radialGradient>
      <radialGradient :id="id('flame')" cx=".5" cy=".75" r=".7">
        <stop offset="0" stop-color="#fffbe6" />
        <stop offset=".45" stop-color="#ffd25a" />
        <stop offset="1" stop-color="#ff7a1a" />
      </radialGradient>
      <linearGradient :id="id('edge')" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stop-color="#000" stop-opacity="0" />
        <stop offset="1" stop-color="#000" stop-opacity=".5" />
      </linearGradient>
    </defs>

    <rect width="150" height="500" :fill="fill('wood')" />
    <g fill="none" stroke="#000" stroke-opacity=".25" stroke-width=".8">
      <path d="M38 0V500M75 0V500M112 0V500" />
    </g>
    <rect x="3" y="3" width="144" height="494" fill="none" stroke="#b8893b" stroke-opacity=".5" stroke-width="2" />

    <!-- Brass plate with a lit deepam -->
    <rect x="14" y="12" width="122" height="42" rx="4" :fill="fill('band')" stroke="#5c3f10" stroke-width="1" />
    <rect x="19" y="16" width="112" height="34" rx="3" fill="none" stroke="#5c3f10" stroke-opacity=".5" />
    <g transform="translate(75 0)">
      <path d="M0 18c4.5 5 5.4 9 0 14-5.4-5-4.5-9 0-14z" :fill="fill('flame')" />
      <path d="M-16 34c3 7 29 7 32 0-5-2-27-2-32 0z" fill="#7a5418" />
      <path d="M-5 41h10l2 5H-7z" fill="#7a5418" />
    </g>
    <g fill="#7a5418">
      <circle cx="30" cy="33" r="3" />
      <circle cx="120" cy="33" r="3" />
    </g>

    <!-- Brass bands -->
    <g v-for="y in BANDS" :key="y">
      <rect x="3" :y="y" width="144" height="11" :fill="fill('band')" />
      <circle v-for="x in [14, 48, 82, 116]" :key="x" :cx="x" :cy="y + 5.5" r="2.4" fill="#5c3f10" fill-opacity=".7" />
    </g>

    <!-- Brass bosses -->
    <g>
      <g v-for="boss in bosses" :key="`${boss.x}-${boss.y}`">
        <circle :cx="boss.x" :cy="boss.y + 1.5" r="7" fill="#000" fill-opacity=".35" />
        <circle :cx="boss.x" :cy="boss.y" r="7" :fill="fill('boss')" stroke="#4d3410" stroke-width=".5" />
        <circle :cx="boss.x - 2" :cy="boss.y - 2.2" r="1.8" fill="#fffbe6" fill-opacity=".75" />
      </g>
    </g>

    <rect x="136" width="14" height="500" :fill="fill('edge')" />

    <!-- Large ring knocker -->
    <g>
      <circle cx="122" cy="262" r="12" :fill="fill('boss')" stroke="#4d3410" stroke-width=".8" />
      <circle cx="122" cy="262" r="8" fill="none" stroke="#5c3f10" stroke-width=".7" stroke-dasharray="1.4 1.6" />
      <circle cx="122" cy="262" r="3.6" fill="#4d3410" />
      <g data-door-ring>
        <circle cx="122" cy="284" r="16" fill="none" :stroke="fill('band')" stroke-width="4.5" />
        <path d="M110 274a16 16 0 0 1 12-6" fill="none" stroke="#fff6cf" stroke-opacity=".7" stroke-width="1.2" />
      </g>
    </g>
  </svg>
</template>
