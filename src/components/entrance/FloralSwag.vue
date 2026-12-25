<script setup>
import { computed } from 'vue'

/** A draped string of roses and jasmine buds across the top of the doorway. */
const props = defineProps({
  flowers: { type: Number, default: 15 },
})

const WIDTH = 320
const ROSES = ['#e0505f', '#f4a3b4', '#c0262d']

/** A point on the drape (the quadratic curve drawn in the template) at 0 ≤ t ≤ 1. */
function along(t) {
  return { x: 6 + (WIDTH - 12) * t, y: 6 + 56 * t * (1 - t) }
}

const roses = computed(() =>
  Array.from({ length: props.flowers }, (_, i) => {
    const point = along(i / (props.flowers - 1))
    return { key: i, ...point, color: ROSES[i % ROSES.length], r: i % 2 ? 6.5 : 8 }
  }),
)
const buds = computed(() =>
  Array.from({ length: props.flowers - 1 }, (_, i) => {
    const point = along((i + 0.5) / (props.flowers - 1))
    return { key: i, x: point.x, y: point.y + 4 }
  }),
)
</script>

<template>
  <svg viewBox="0 0 320 60" class="swag" aria-hidden="true" focusable="false">
    <path d="M6 6Q160 62 314 6" fill="none" stroke="#4d7a2f" stroke-width="3" />
    <g v-for="bud in buds" :key="`b${bud.key}`" fill="#fffaf0" stroke="#d9cfb8" stroke-width=".5">
      <ellipse :cx="bud.x - 3" :cy="bud.y" rx="2" ry="3.2" />
      <ellipse :cx="bud.x + 3" :cy="bud.y" rx="2" ry="3.2" />
      <ellipse :cx="bud.x" :cy="bud.y + 3" rx="2" ry="3.2" />
    </g>
    <g v-for="rose in roses" :key="`r${rose.key}`">
      <circle :cx="rose.x" :cy="rose.y" :r="rose.r" :fill="rose.color" stroke="#7a1020" stroke-opacity=".35" stroke-width=".6" />
      <circle :cx="rose.x" :cy="rose.y" :r="rose.r * 0.55" fill="none" stroke="#7a1020" stroke-opacity=".35" stroke-width=".8" />
      <circle :cx="rose.x - rose.r * 0.3" :cy="rose.y - rose.r * 0.35" :r="rose.r * 0.25" fill="#fff" fill-opacity=".35" />
    </g>
    <g fill="#fffaf0" stroke="#d9cfb8" stroke-width=".5">
      <path d="M6 6c-2 14-1 30 2 44" fill="none" stroke="#fffaf0" stroke-width="3" stroke-dasharray="2 3" />
      <path d="M314 6c2 14 1 30-2 44" fill="none" stroke="#fffaf0" stroke-width="3" stroke-dasharray="2 3" />
    </g>
  </svg>
</template>

<style scoped>
.swag {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
  filter: drop-shadow(0 4px 3px rgb(0 0 0 / 0.35));
}
</style>
