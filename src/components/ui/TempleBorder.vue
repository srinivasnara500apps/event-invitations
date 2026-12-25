<script setup>
import { useId } from 'vue'

/**
 * Temple (gopuram) border strip, like the woven border of a Gadwal or Dharmavaram silk saree.
 * Used as a seam between ivory and maroon sections.
 */
defineProps({
  /** Points the gopuram motifs up or down. */
  flip: { type: Boolean, default: false },
})

const patternId = `temple-border-${useId()}`
</script>

<template>
  <svg
    class="block h-4 w-full sm:h-5"
    :class="{ '-scale-y-100': flip }"
    preserveAspectRatio="none"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <pattern :id="patternId" width="24" height="20" patternUnits="userSpaceOnUse">
        <rect width="24" height="20" style="fill: var(--color-maroon-800)" />
        <path d="M0 20 L12 5 L24 20 Z" fill="#b8893b" />
        <path d="M5 20 L12 11 L19 20 Z" style="fill: var(--color-maroon-800)" />
        <circle cx="12" cy="3" r="1.6" fill="#e4c989" />
        <rect y="18.5" width="24" height="1.5" fill="#e4c989" />
      </pattern>
    </defs>
    <rect width="100%" height="100%" :fill="`url(#${patternId})`" />
  </svg>
</template>
