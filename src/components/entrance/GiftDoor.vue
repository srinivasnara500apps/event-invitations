<script setup>
import { useId } from 'vue'

/**
 * Birthday doors: the two leaves together form a wrapped present. Each leaf carries half of the
 * ribbon and half of the bow along the meeting edge, so opening the doors unwraps the gift.
 * Stars and confetti dots decorate the paper. Shown inside DoorLeaf.
 */
const uid = useId()
const id = (name) => `gift-door-${name}-${uid}`
const fill = (name) => `url(#${id(name)})`

const STARS = [
  { x: 46, y: 70, s: 1 },
  { x: 92, y: 118, s: 0.7 },
  { x: 40, y: 164, s: 0.55 },
  { x: 58, y: 352, s: 0.8 },
  { x: 100, y: 424, s: 0.6 },
]
const CONFETTI = [
  { x: 30, y: 40, c: '#ffc93c' },
  { x: 108, y: 54, c: '#ff5d8f' },
  { x: 74, y: 98, c: '#3ec1d3' },
  { x: 26, y: 122, c: '#8f6ee8' },
  { x: 112, y: 182, c: '#ffc93c' },
  { x: 64, y: 206, c: '#ff5d8f' },
  { x: 30, y: 300, c: '#ffc93c' },
  { x: 96, y: 312, c: '#3ec1d3' },
  { x: 36, y: 404, c: '#ff5d8f' },
  { x: 80, y: 462, c: '#8f6ee8' },
  { x: 116, y: 384, c: '#ffc93c' },
]
const STAR = 'M0-12L3.5-3.8 12.4-3.7 5.6 2 8 10.6 0 5.6-8 10.6-5.6 2-12.4-3.7-3.5-3.8z'
</script>

<template>
  <svg viewBox="0 0 150 500" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient :id="id('paper')" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stop-color="#7c5cd6" />
        <stop offset=".55" stop-color="#6a49c4" />
        <stop offset="1" stop-color="#5233a8" />
      </linearGradient>
      <linearGradient :id="id('ribbon')" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stop-color="#e64980" />
        <stop offset=".5" stop-color="#ff7aa6" />
        <stop offset="1" stop-color="#d6336c" />
      </linearGradient>
      <linearGradient :id="id('ribbonH')" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stop-color="#ff7aa6" />
        <stop offset=".5" stop-color="#e64980" />
        <stop offset="1" stop-color="#c2255c" />
      </linearGradient>
      <linearGradient :id="id('gold')" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stop-color="#fff1b8" />
        <stop offset="1" stop-color="#e2b24a" />
      </linearGradient>
      <pattern :id="id('dots')" width="18" height="18" patternUnits="userSpaceOnUse">
        <circle cx="4" cy="4" r="1.4" fill="#fff" fill-opacity=".22" />
        <circle cx="13" cy="13" r="1.4" fill="#fff" fill-opacity=".22" />
      </pattern>
    </defs>

    <rect width="150" height="500" :fill="fill('paper')" />
    <rect width="150" height="500" :fill="fill('dots')" />
    <rect x="5" y="5" width="140" height="490" rx="3" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.5" stroke-dasharray="6 5" />

    <!-- Confetti and stars -->
    <rect
      v-for="(bit, i) in CONFETTI"
      :key="`c${i}`"
      :x="bit.x"
      :y="bit.y"
      width="4"
      height="8"
      rx="1"
      :fill="bit.c"
      :transform="`rotate(${(i * 47) % 90 - 45} ${bit.x + 2} ${bit.y + 4})`"
    />
    <path
      v-for="(star, i) in STARS"
      :key="`s${i}`"
      :d="STAR"
      :transform="`translate(${star.x} ${star.y}) scale(${star.s})`"
      :fill="fill('gold')"
      stroke="#b8862c"
      stroke-width=".6"
    />

    <!-- Ribbon: across the middle and down the meeting edge -->
    <rect y="232" width="150" height="30" :fill="fill('ribbonH')" />
    <path d="M0 237H150M0 257H150" stroke="#fff" stroke-opacity=".35" stroke-width="1" />
    <rect x="130" width="20" height="500" :fill="fill('ribbon')" />
    <path d="M135 0V500" stroke="#fff" stroke-opacity=".35" stroke-width="1" />

    <!-- Half of the bow -->
    <g stroke="#a51d4f" stroke-width="1">
      <path d="M147 254L114 328 127 326 130 341 150 270z" fill="#d6336c" />
      <path d="M150 240C124 194 84 202 94 236 102 260 136 255 150 249z" fill="#ff5d8f" />
      <path d="M150 242C132 216 106 216 110 236 114 250 138 248 150 245z" fill="#c2255c" fill-opacity=".5" stroke="none" />
      <path d="M150 232c-9 0-14 7-14 15s5 15 14 15z" fill="#ff7aa6" />
    </g>
  </svg>
</template>
