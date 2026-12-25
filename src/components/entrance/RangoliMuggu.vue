<script setup>
/**
 * A muggu (rangoli) drawn on the floor in front of the threshold: rice-flour lines with turmeric and
 * kumkum colour. Flowers are drawn round and squashed so they lie flat on the floor; strokes keep
 * their width.
 */
const BIG = Array.from({ length: 8 }, (_, i) => ({ angle: i * 45, fill: i % 2 ? '#b3121f' : '#f2b705' }))
const SMALL_AT = [-118, -62, 62, 118]
const DOTS_AT = [-142, -90, -40, 40, 90, 142]
</script>

<template>
  <svg viewBox="0 0 300 30" class="muggu" aria-hidden="true" focusable="false">
    <g fill="none" stroke="#fff8e6" stroke-width="1.2" stroke-linecap="round">
      <!-- The creeper joining the flowers. -->
      <path d="M8 15c12-7 24-7 36 0s24 7 36 0 24-7 36 0M184 15c12-7 24-7 36 0s24 7 36 0 24-7 36 0" />
    </g>

    <g transform="translate(150 15) scale(1 .42)">
      <ellipse
        v-for="petal in BIG"
        :key="petal.angle"
        cx="0"
        cy="-15"
        rx="6.5"
        ry="12"
        :transform="`rotate(${petal.angle})`"
        :fill="petal.fill"
        stroke="#fff8e6"
        stroke-width="1.2"
        vector-effect="non-scaling-stroke"
      />
      <circle r="6" fill="#2f9e44" stroke="#fff8e6" stroke-width="1.2" vector-effect="non-scaling-stroke" />
      <circle r="2.2" fill="#fff8e6" />
      <circle
        v-for="petal in BIG"
        :key="`dot-${petal.angle}`"
        r="1.8"
        cy="-33"
        :transform="`rotate(${petal.angle + 22.5})`"
        fill="#fff8e6"
      />
    </g>

    <g v-for="x in SMALL_AT" :key="x" :transform="`translate(${150 + x} 15) scale(1 .42)`">
      <ellipse
        v-for="angle in [45, 135, 225, 315]"
        :key="angle"
        cx="0"
        cy="-8"
        rx="4"
        ry="7"
        :transform="`rotate(${angle})`"
        fill="#f2b705"
        stroke="#fff8e6"
        stroke-width="1"
        vector-effect="non-scaling-stroke"
      />
      <circle r="2.6" fill="#b3121f" stroke="#fff8e6" stroke-width="1" vector-effect="non-scaling-stroke" />
    </g>

    <circle v-for="x in DOTS_AT" :key="`d${x}`" :cx="150 + x" cy="15" r="1.6" fill="#fff8e6" />
  </svg>
</template>

<style scoped>
.muggu {
  display: block;
  overflow: visible;
}
</style>
