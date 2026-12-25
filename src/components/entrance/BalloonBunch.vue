<script setup>
import { useId } from 'vue'

/**
 * Three balloons bobbing beside the door, their strings tied with a bow on the door post (near the
 * box's inner edge). `side="right"` mirrors the bunch.
 */
defineProps({
  side: { type: String, default: 'left' },
})

const uid = useId()
const BALLOONS = [
  { cx: 24, cy: 30, rx: 17, ry: 21, color: '#ff5d8f', knot: [24, 52] },
  { cx: 50, cy: 22, rx: 16, ry: 20, color: '#ffc93c', knot: [50, 43] },
  { cx: 40, cy: 62, rx: 15, ry: 19, color: '#3ec1d3', knot: [40, 82] },
]
const shine = (i) => `balloon-shine-${uid}-${i}`
</script>

<template>
  <div class="balloons" :class="`balloons--${side}`" aria-hidden="true">
    <svg viewBox="0 0 72 160" class="balloons__art" preserveAspectRatio="xMidYMin meet" focusable="false">
      <defs>
        <radialGradient v-for="(balloon, i) in BALLOONS" :id="shine(i)" :key="i" cx=".35" cy=".3" r=".8">
          <stop offset="0" stop-color="#fff" stop-opacity=".75" />
          <stop offset=".25" :stop-color="balloon.color" />
          <stop offset="1" :stop-color="balloon.color" stop-opacity=".85" />
        </radialGradient>
      </defs>
      <g fill="none" stroke="#f8e7b0" stroke-opacity=".8" stroke-width=".8">
        <path d="M24 54C22 90 46 120 55 146" />
        <path d="M50 45C60 80 50 120 55 146" />
        <path d="M40 84C38 110 52 130 55 146" />
      </g>
      <g v-for="(balloon, i) in BALLOONS" :key="i" class="balloons__one" :style="{ animationDelay: `${-i * 0.9}s` }">
        <ellipse :cx="balloon.cx" :cy="balloon.cy" :rx="balloon.rx" :ry="balloon.ry" :fill="`url(#${shine(i)})`" />
        <path :d="`M${balloon.knot[0] - 3} ${balloon.knot[1] + 3}l3-4 3 4z`" :fill="balloon.color" />
      </g>
      <g class="balloons__bow" fill="#ff7aa6" stroke="#c2255c" stroke-width=".6" stroke-linejoin="round">
        <path d="M54 147l-4 9h3zM56 147l3 9h-3z" />
        <path d="M55 147c-5-6-11-4-10 1s6 3 10-1zM55 147c5-6 11-4 10 1s-6 3-10-1z" />
        <circle cx="55" cy="147" r="1.8" />
      </g>
    </svg>
  </div>
</template>

<style scoped>
.balloons {
  pointer-events: none;
  filter: drop-shadow(0 6px 6px rgb(0 0 0 / 0.35));
}

.balloons--right {
  transform: scaleX(-1);
}

.balloons__art {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.balloons__one {
  animation: balloon-bob 4.2s ease-in-out infinite;
}

@keyframes balloon-bob {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-4px);
  }
}
</style>
