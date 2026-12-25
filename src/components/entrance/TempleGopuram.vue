<script setup>
import { useId } from 'vue'

/**
 * A gopuram: the tiered tower above a South Indian temple gateway, crowned with golden kalasams.
 * Drawn on a 320 × 140 viewBox so it spans the door frame.
 */
const uid = useId()
const id = (name) => `gopuram-${name}-${uid}`

/** Each tier is narrower than the one below it; niches sit along every tier. */
const TIERS = [
  { y: 112, h: 26, x: 26, w: 268 },
  { y: 88, h: 24, x: 46, w: 228 },
  { y: 66, h: 22, x: 66, w: 188 },
  { y: 46, h: 20, x: 86, w: 148 },
]
const niches = TIERS.flatMap((tier, t) => {
  const count = 9 - t * 2
  const step = tier.w / count
  return Array.from({ length: count }, (_, i) => ({
    key: `${t}-${i}`,
    x: tier.x + step * i + step * 0.3,
    y: tier.y + tier.h * 0.25,
    w: step * 0.4,
    h: tier.h * 0.55,
  }))
})
</script>

<template>
  <svg viewBox="0 0 320 140" class="gopuram" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient :id="id('stone')" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stop-color="#8c5a28" />
        <stop offset=".3" stop-color="#d9a25f" />
        <stop offset=".55" stop-color="#e8b977" />
        <stop offset="1" stop-color="#8c5a28" />
      </linearGradient>
      <linearGradient :id="id('gold')" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stop-color="#fff1b8" />
        <stop offset=".5" stop-color="#e2b24a" />
        <stop offset="1" stop-color="#8a6224" />
      </linearGradient>
    </defs>

    <g v-for="tier in TIERS" :key="tier.y">
      <rect :x="tier.x" :y="tier.y" :width="tier.w" :height="tier.h" :fill="`url(#${id('stone')})`" stroke="#5c3510" stroke-width="1" />
      <rect :x="tier.x - 4" :y="tier.y - 3" :width="tier.w + 8" height="4" rx="1" fill="#f0c987" stroke="#5c3510" stroke-width=".6" />
    </g>
    <rect
      v-for="niche in niches"
      :key="niche.key"
      :x="niche.x"
      :y="niche.y"
      :width="niche.w"
      :height="niche.h"
      rx="2"
      fill="#5c2e0c"
      fill-opacity=".7"
    />

    <!-- Shala: the barrel-vaulted crown -->
    <path d="M100 46c0-14 12-22 24-24h72c12 2 24 10 24 24z" :fill="`url(#${id('stone')})`" stroke="#5c3510" stroke-width="1" />
    <path d="M118 40c0-6 6-10 12-11M190 29c6 1 12 5 12 11" fill="none" stroke="#5c3510" stroke-opacity=".6" />
    <circle cx="160" cy="34" r="7" fill="#5c2e0c" fill-opacity=".7" />

    <!-- Kalasams -->
    <g v-for="x in [124, 160, 196]" :key="x" :fill="`url(#${id('gold')})`" stroke="#6b4915" stroke-width=".6">
      <path :d="`M${x - 5} 22h10l-1.5-4h-7z`" />
      <ellipse :cx="x" cy="13.5" rx="5.5" ry="5" />
      <path :d="`M${x - 1.6} 9c0-3 .6-5 1.6-8 1 3 1.6 5 1.6 8z`" />
    </g>
  </svg>
</template>

<style scoped>
/* Its width comes from the entrance (it spans the door frame). */
.gopuram {
  display: block;
  height: auto;
  filter: drop-shadow(0 8px 10px rgb(0 0 0 / 0.45));
}
</style>
