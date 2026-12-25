<script setup>
import { useId } from 'vue'

/**
 * Doors for other special occasions: one leaf of a grand ivory-lacquered door with gold mouldings,
 * an arched top panel with a floral medallion, a tall centre panel and a gold ring knocker.
 * Shown inside DoorLeaf.
 */
const uid = useId()
const id = (name) => `grand-door-${name}-${uid}`
const fill = (name) => `url(#${id(name)})`

const PETALS = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330]
</script>

<template>
  <svg viewBox="0 0 150 500" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient :id="id('lacquer')" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stop-color="#d9ccb0" />
        <stop offset=".25" stop-color="#f4ecdb" />
        <stop offset=".6" stop-color="#fbf6ea" />
        <stop offset=".9" stop-color="#ece1c8" />
        <stop offset="1" stop-color="#cbbd9e" />
      </linearGradient>
      <linearGradient :id="id('panel')" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stop-color="#f1e8d4" />
        <stop offset="1" stop-color="#e6d9bb" />
      </linearGradient>
      <linearGradient :id="id('gold')" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stop-color="#f3dc9b" />
        <stop offset=".45" stop-color="#c99a45" />
        <stop offset="1" stop-color="#8a6224" />
      </linearGradient>
      <radialGradient :id="id('boss')" cx=".35" cy=".3" r=".75">
        <stop offset="0" stop-color="#fff4c8" />
        <stop offset=".35" stop-color="#e2b95c" />
        <stop offset="1" stop-color="#7a5520" />
      </radialGradient>
      <linearGradient :id="id('edge')" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stop-color="#5a4a2a" stop-opacity="0" />
        <stop offset="1" stop-color="#5a4a2a" stop-opacity=".35" />
      </linearGradient>
    </defs>

    <rect width="150" height="500" :fill="fill('lacquer')" />
    <rect x="3" y="3" width="144" height="494" fill="none" :stroke="fill('gold')" stroke-width="3" />
    <rect x="9" y="9" width="132" height="482" fill="none" stroke="#b8893b" stroke-opacity=".45" />

    <!-- Arched top panel with a floral medallion -->
    <path d="M22 182V92c0-34 24-58 53-62 29 4 53 28 53 62v90z" :fill="fill('panel')" :stroke="fill('gold')" stroke-width="3" />
    <path d="M29 175V94c0-29 20-49 46-55 26 6 46 26 46 55v81z" fill="none" stroke="#c99a45" stroke-opacity=".6" />
    <g transform="translate(75 112)">
      <ellipse
        v-for="angle in PETALS"
        :key="angle"
        cy="-17"
        rx="5"
        ry="11"
        :transform="`rotate(${angle})`"
        fill="#f6e7c4"
        stroke="#c99a45"
        stroke-width=".8"
      />
      <circle r="9" :fill="fill('boss')" stroke="#7a5520" stroke-width=".6" />
      <circle r="30" fill="none" stroke="#c99a45" stroke-opacity=".5" stroke-dasharray="1.5 3" />
    </g>

    <!-- Tall centre panel -->
    <rect x="22" y="198" width="106" height="170" rx="2" :fill="fill('panel')" :stroke="fill('gold')" stroke-width="3" />
    <rect x="29" y="205" width="92" height="156" fill="none" stroke="#c99a45" stroke-opacity=".6" />
    <path d="M75 222c10 14 10 26 0 38-10-12-10-24 0-38zM75 306c10 14 10 26 0 38-10-12-10-24 0-38z" fill="none" stroke="#c99a45" stroke-opacity=".7" />
    <path d="M44 283h62" stroke="#c99a45" stroke-opacity=".6" />
    <circle cx="75" cy="283" r="4" :fill="fill('boss')" />

    <!-- Lower panel -->
    <rect x="22" y="384" width="106" height="92" rx="2" :fill="fill('panel')" :stroke="fill('gold')" stroke-width="3" />
    <rect x="29" y="391" width="92" height="78" fill="none" stroke="#c99a45" stroke-opacity=".6" />
    <path d="M45 430c10-12 20-12 30 0 10 12 20 12 30 0" fill="none" stroke="#c99a45" stroke-opacity=".7" />

    <rect x="138" width="12" height="500" :fill="fill('edge')" />

    <!-- Gold ring knocker -->
    <g>
      <circle cx="122" cy="262" r="10" :fill="fill('boss')" stroke="#7a5520" stroke-width=".8" />
      <circle cx="122" cy="262" r="3.2" fill="#7a5520" />
      <g data-door-ring>
        <circle cx="122" cy="280" r="13" fill="none" :stroke="fill('gold')" stroke-width="3.6" />
        <path d="M113 271a13 13 0 0 1 9-4" fill="none" stroke="#fffbe8" stroke-opacity=".8" stroke-width="1" />
      </g>
    </g>
  </svg>
</template>
