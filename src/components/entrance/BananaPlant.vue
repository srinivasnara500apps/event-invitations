<script setup>
import { useId } from 'vue'

/**
 * A banana plant (arati chettu), tied on either side of the entrance for Gruhapravesam and other
 * auspicious days. `side="right"` mirrors it so the pair frames the door. It stands on the bottom of
 * the box it is given; the outer leaf tips may reach a little past the box.
 */
defineProps({
  side: { type: String, default: 'left' },
})

const uid = useId()
const id = (name) => `banana-${name}-${uid}`

/** One broad leaf pointing right from its stalk at (0, 0): it arches up and droops at the blunt tip. */
const LEAF = 'M0 0C12-26 44-38 66-16Q71-10 64-5C46-11 22-9 0 0z'
const RIB = 'M0 0C20-22 44-26 65-10'
const VEINS = 'M22-16l4-9M34-19l4-9M46-18l4-7M22-16l4 9M34-19l4 10M46-18l4 10'

/** Where each leaf points, back to front. Left leaves are mirrored right ones; low ones droop. */
const LEAVES = [
  { angle: 48, scale: 0.9, left: true, shade: 'dark' },
  { angle: -55, scale: 0.95, left: false, shade: 'dark' },
  { angle: 18, scale: 0.95, left: true, shade: 'light' },
  { angle: -20, scale: 0.9, left: false, shade: 'light' },
  { angle: -28, scale: 0.8, left: true, shade: 'light' },
  { angle: 25, scale: 0.8, left: false, shade: 'light' },
]
const transformOf = (leaf) =>
  `translate(60 112) rotate(${leaf.angle}) scale(${leaf.left ? -leaf.scale : leaf.scale} ${leaf.scale})`

/** A small hand of bananas below the crown, on the outer side: [x, y] of each finger's base. */
const FINGERS = [
  [47, 132], [43, 131], [39, 132], [35, 134],
  [45, 141], [41, 140], [37, 141], [33, 143],
  [42, 150], [38, 149], [34, 151],
]
</script>

<template>
  <div class="banana" :class="`banana--${side}`" aria-hidden="true">
    <svg viewBox="10 0 100 420" preserveAspectRatio="xMidYMax meet" class="banana__art" focusable="false">
      <defs>
        <linearGradient :id="id('trunk')" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stop-color="#5f7f2a" />
          <stop offset=".45" stop-color="#a8c25a" />
          <stop offset="1" stop-color="#4f6d22" />
        </linearGradient>
        <linearGradient :id="id('light')" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stop-color="#5e9a2c" />
          <stop offset=".5" stop-color="#8cc04c" />
          <stop offset="1" stop-color="#4f8a2a" />
        </linearGradient>
        <linearGradient :id="id('dark')" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stop-color="#3a6b1c" />
          <stop offset=".5" stop-color="#5e9433" />
          <stop offset="1" stop-color="#2f5d19" />
        </linearGradient>
      </defs>

      <path d="M53 112C52 210 49 320 47 420h26c-2-100-5-210-6-308z" :fill="`url(#${id('trunk')})`" />
      <path d="M57 130c-1 90-3 190-4 290M63 130c1 90 3 190 4 290" stroke="#3f5a18" stroke-opacity=".35" fill="none" />

      <g class="banana__crown">
        <!-- The young leaf, still rolled, rising from the centre. -->
        <path d="M58 116C57 86 58 58 61 38c3 20 4 48 3 78z" fill="#9fcc5a" stroke="#2c4f15" stroke-width=".7" />
        <path d="M61 44v70" stroke="#e3f0b8" stroke-opacity=".6" stroke-width=".8" />

        <template v-for="(leaf, i) in LEAVES" :key="i">
          <!-- The hand of bananas and its flower hang under the drooping front leaves. -->
          <g v-if="i === 4" class="banana__bunch">
            <path d="M56 116c-13 4-20 18-21 40" fill="none" stroke="#5f7f2a" stroke-width="2.4" />
            <path
              v-for="([x, y], j) in FINGERS"
              :key="j"
              :d="`M${x} ${y}c3-5 2-10-2-12 2 4 1 8-1 12z`"
              fill="#c9d64a"
              stroke="#6b7a1e"
              stroke-width=".5"
            />
            <path d="M35 156c6 4 7 14 0 22-7-8-6-18 0-22z" fill="#7a1f3d" stroke="#4a0f24" stroke-width=".6" />
            <path d="M33 162c-1 3-1 7 1 10" fill="none" stroke="#c45a7e" stroke-width=".8" />
          </g>
          <g :transform="transformOf(leaf)">
            <path :d="LEAF" :fill="`url(#${id(leaf.shade)})`" stroke="#24440f" stroke-width=".7" />
            <path :d="VEINS" stroke="#24440f" stroke-opacity=".35" stroke-width=".6" fill="none" />
            <path :d="RIB" fill="none" stroke="#e3f0b8" stroke-opacity=".75" stroke-width="1.1" />
          </g>
        </template>
      </g>

      <path d="M48 310h24" stroke="#f2b705" stroke-width="4" />
      <path d="M48 310h24" stroke="#b3121f" stroke-width="1.2" stroke-dasharray="2 4" />
    </svg>
  </div>
</template>

<style scoped>
.banana {
  pointer-events: none;
  filter: drop-shadow(0 6px 6px rgb(0 0 0 / 0.4));
}

.banana--right {
  transform: scaleX(-1);
}

.banana__art {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.banana__crown {
  transform-box: fill-box;
  transform-origin: 50% 100%;
  animation: banana-sway 7s ease-in-out infinite;
}

@keyframes banana-sway {
  0%,
  100% {
    transform: rotate(-1.2deg);
  }
  50% {
    transform: rotate(1.2deg);
  }
}
</style>
