<script setup>
import { computed, useId } from 'vue'

/**
 * Mamidi thoranam: a string of mango leaves with marigolds, hung across the doorway for every
 * auspicious occasion in Andhra homes.
 */
const props = defineProps({
  leaves: { type: Number, default: 13 },
})

const uid = useId()
const id = (name) => `toran-${name}-${uid}`

const WIDTH = 320
const items = computed(() => {
  const step = (WIDTH - 20) / (props.leaves - 1)
  return Array.from({ length: props.leaves }, (_, i) => {
    const x = 10 + i * step
    // Gentle droop of the string towards the middle.
    const t = i / (props.leaves - 1)
    const y = 7 + Math.sin(Math.PI * t) * 5
    return {
      x,
      y,
      tilt: (i % 2 === 0 ? -1 : 1) * (4 + (i % 3) * 3),
      length: i % 2 === 0 ? 1 : 0.86,
      shade: i % 3,
      flowerX: x + step / 2,
      flowerY: 7 + Math.sin(Math.PI * ((i + 0.5) / (props.leaves - 1))) * 5,
      flowerColor: i % 2 === 0 ? 'orange' : 'yellow',
    }
  })
})
</script>

<template>
  <svg :viewBox="`0 0 ${WIDTH} 62`" class="mango-toran block w-full" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient v-for="(colors, i) in [['#77a842', '#2f5219'], ['#5d8f34', '#264512'], ['#8cb851', '#3a6420']]" :id="id(`leaf-${i}`)" :key="i" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" :stop-color="colors[0]" />
        <stop offset="1" :stop-color="colors[1]" />
      </linearGradient>
      <radialGradient :id="id('orange')" cx=".4" cy=".35" r=".7">
        <stop offset="0" stop-color="#ffd66b" />
        <stop offset=".55" stop-color="#f28c0f" />
        <stop offset="1" stop-color="#c25a05" />
      </radialGradient>
      <radialGradient :id="id('yellow')" cx=".4" cy=".35" r=".7">
        <stop offset="0" stop-color="#fff2a8" />
        <stop offset=".55" stop-color="#f7c21b" />
        <stop offset="1" stop-color="#d7930a" />
      </radialGradient>
    </defs>

    <path
      :d="`M0 7 Q${WIDTH / 2} 19 ${WIDTH} 7`"
      fill="none"
      stroke="#e8c45a"
      stroke-width="1.6"
      stroke-dasharray="3 1.5"
    />

    <g v-for="(item, i) in items" :key="i" class="mango-toran__leaf" :style="{ '--sway-delay': `${(i % 5) * -0.7}s` }">
      <g :transform="`translate(${item.x} ${item.y}) rotate(${item.tilt}) scale(${item.length})`">
        <path d="M0 0C8 7 10 24 0 42-10 24-8 7 0 0z" :fill="`url(#${id(`leaf-${item.shade}`)})`" stroke="#1f3a0d" stroke-width=".5" />
        <path d="M0 2V39" stroke="#c8e09a" stroke-opacity=".55" stroke-width=".7" />
      </g>
    </g>

    <g v-for="(item, i) in items.slice(0, -1)" :key="`f-${i}`">
      <circle :cx="item.flowerX" :cy="item.flowerY + 1" r="6.4" :fill="`url(#${id(item.flowerColor)})`" />
      <circle
        :cx="item.flowerX"
        :cy="item.flowerY + 1"
        r="4.6"
        fill="none"
        stroke="#b4500a"
        stroke-opacity=".55"
        stroke-width="1.3"
        stroke-dasharray="1 1.5"
      />
    </g>
  </svg>
</template>

<style scoped>
.mango-toran__leaf {
  transform-box: fill-box;
  transform-origin: 50% 0%;
  animation: leaf-sway 4.5s ease-in-out infinite;
  animation-delay: var(--sway-delay);
}

@keyframes leaf-sway {
  0%,
  100% {
    transform: rotate(-2deg);
  }
  50% {
    transform: rotate(2deg);
  }
}
</style>
