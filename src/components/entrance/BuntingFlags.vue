<script setup>
import { computed } from 'vue'

/** Party bunting: triangular flags on a string that droops across the doorway. */
const props = defineProps({
  flags: { type: Number, default: 11 },
})

const WIDTH = 320
const COLORS = ['#ff5d8f', '#ffc93c', '#3ec1d3', '#8f6ee8', '#6fd08c']

const items = computed(() => {
  const step = (WIDTH - 24) / props.flags
  return Array.from({ length: props.flags }, (_, i) => {
    const x = 12 + step * i
    const mid = x + step / 2
    // Height of the string (the curve drawn below) at a given x, so each flag hangs from it.
    const sag = (cx) => {
      const t = (cx - 4) / (WIDTH - 8)
      return 4 + 40 * t * (1 - t)
    }
    return {
      key: i,
      color: COLORS[i % COLORS.length],
      points: `${x + 1},${sag(x + 1)} ${x + step - 1},${sag(x + step - 1)} ${mid},${sag(mid) + step * 1.15}`,
      dot: { x: mid, y: sag(mid) + step * 0.45 },
    }
  })
})
</script>

<template>
  <svg viewBox="0 0 320 60" class="bunting" aria-hidden="true" focusable="false">
    <path d="M4 4Q160 44 316 4" fill="none" stroke="#f8e7b0" stroke-width="1.5" />
    <g v-for="flag in items" :key="flag.key" class="bunting__flag">
      <polygon :points="flag.points" :fill="flag.color" stroke="#000" stroke-opacity=".15" stroke-width=".6" />
      <circle :cx="flag.dot.x" :cy="flag.dot.y" r="2.2" fill="#fff" fill-opacity=".7" />
    </g>
  </svg>
</template>

<style scoped>
.bunting {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
}

.bunting__flag {
  transform-box: fill-box;
  transform-origin: 50% 0;
  animation: flag-flutter 2.8s ease-in-out infinite;
}

.bunting__flag:nth-child(odd) {
  animation-delay: -1.4s;
}

@keyframes flag-flutter {
  0%,
  100% {
    transform: rotate(-3deg);
  }
  50% {
    transform: rotate(3deg);
  }
}
</style>
