<script setup>
import { computed } from 'vue'

/**
 * Small inline icon set (stroke icons inherit `currentColor`).
 * Kept local to avoid shipping an icon library for ~20 glyphs.
 */
const ICONS = {
  play: { fill: true, paths: ['M8 5.5v13a.5.5 0 0 0 .77.42l10.2-6.5a.5.5 0 0 0 0-.84L8.77 5.08A.5.5 0 0 0 8 5.5z'] },
  pause: { fill: true, paths: ['M7 5h3.2v14H7z', 'M13.8 5H17v14h-3.2z'] },
  volume: { paths: ['M4 9.5h3.5L12 5.5v13l-4.5-4H4z', 'M15.5 9a4 4 0 0 1 0 6', 'M18 6.5a7.5 7.5 0 0 1 0 11'] },
  mute: { paths: ['M4 9.5h3.5L12 5.5v13l-4.5-4H4z', 'M16 9.5l5 5', 'M21 9.5l-5 5'] },
  music: { paths: ['M9 18.5V6l11-2.5v12.5', 'M9 18.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z', 'M20 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z'] },
  'map-pin': { paths: ['M12 21s-7-6.1-7-11.5a7 7 0 0 1 14 0C19 14.9 12 21 12 21z', 'M14.5 9.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z'] },
  navigation: { paths: ['M3.5 11.2L20.5 3.5l-7.7 17-1.9-7.4z'] },
  calendar: { paths: ['M4.5 6.5h15v13h-15z', 'M4.5 10.5h15', 'M8.5 4v4', 'M15.5 4v4'] },
  clock: { paths: ['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z', 'M12 7v5l3.2 2'] },
  share: { paths: ['M12 15V3.5', 'M7.5 8L12 3.5 16.5 8', 'M5 12.5v7h14v-7'] },
  close: { paths: ['M6 6l12 12', 'M18 6L6 18'] },
  'chevron-left': { paths: ['M15 5l-7 7 7 7'] },
  'chevron-right': { paths: ['M9 5l7 7-7 7'] },
  'chevron-down': { paths: ['M5 9l7 7 7-7'] },
  expand: { paths: ['M14.5 4.5h5v5', 'M19.5 4.5l-6 6', 'M9.5 19.5h-5v-5', 'M4.5 19.5l6-6'] },
  heart: { paths: ['M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z'] },
  check: { paths: ['M5 12.5l4.5 4.5L19 7.5'] },
  phone: { paths: ['M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4.5 5.5a2 2 0 0 1 2-2z'] },
  whatsapp: {
    paths: [
      'M12 3.2a8.8 8.8 0 0 0-7.6 13.2L3.2 20.8l4.5-1.2A8.8 8.8 0 1 0 12 3.2z',
      'M9.2 7.9c.3-.1.6 0 .8.3l.9 1.9c.1.3 0 .6-.2.8l-.6.6c.6 1.3 1.6 2.3 2.9 2.9l.6-.6c.2-.2.5-.3.8-.2l1.9.9c.3.2.4.5.3.8-.3 1.1-1.2 1.7-2.2 1.5-3-.6-5.4-3-6-6-.2-1 .4-1.9 1.5-2.2z',
    ],
  },
  // Function / ritual glyphs (drawn on the same 24px grid).
  turmeric: { paths: ['M3.5 12.5h17a8.5 5.5 0 0 1-17 0z', 'M7 12.5c.8-3 2.8-4.6 5-4.6s4.2 1.6 5 4.6', 'M12 4v2', 'M9 5l.6 1.8', 'M15 5l-.6 1.8'] },
  henna: { paths: ['M12 2.8c5 4 6.2 10 0 18.4-6.2-8.4-5-14.4 0-18.4z', 'M12 7v11', 'M12 10.5l-2.5-2', 'M12 10.5l2.5-2', 'M12 14l-3-2.2', 'M12 14l3-2.2'] },
  umbrella: { paths: ['M2.8 12.5a9.2 7 0 0 1 18.4 0z', 'M12 12.5v6.3a2 2 0 0 1-4 0', 'M12 3.8V5.5', 'M7.2 12.5c.6-3 2.6-5.8 4.8-7', 'M16.8 12.5c-.6-3-2.6-5.8-4.8-7'] },
  kalash: { paths: ['M7.5 12h9c2.2 2.4 2.2 6.8-.8 9h-7.4c-3-2.2-3-6.6-.8-9z', 'M9 9.5h6V12H9z', 'M12 9.5a2.6 2.6 0 1 1 0-5.2 2.6 2.6 0 0 1 0 5.2z', 'M9 9.5C7.5 8.5 6 8.5 4.5 9', 'M15 9.5c1.5-1 3-1 4.5-.5', 'M7 16h10'] },
  diya: { paths: ['M3.5 15c2.4 4.6 14.6 4.6 17 0z', 'M3.5 15c3-1 14-1 17 0', 'M12 4.5c2.2 2.2 2.2 5 0 7-2.2-2-2.2-4.8 0-7z', 'M12 9v2.5'] },
  cake: { paths: ['M4.5 20.5h15v-7h-15z', 'M4.5 16c2.5 1.6 5 1.6 7.5 0s5-1.6 7.5 0', 'M8 13.5v-3', 'M12 13.5v-3', 'M16 13.5v-3', 'M8 8.2c.8-.9.8-1.9 0-3-.8 1.1-.8 2.1 0 3z', 'M12 8.2c.8-.9.8-1.9 0-3-.8 1.1-.8 2.1 0 3z', 'M16 8.2c.8-.9.8-1.9 0-3-.8 1.1-.8 2.1 0 3z'] },
  gift: { paths: ['M4.5 11h15v9.5h-15z', 'M3.5 7.5h17V11h-17z', 'M12 7.5v13', 'M12 7.5C10 4 6.5 4 7 6.2 7.4 7.6 10 7.5 12 7.5z', 'M12 7.5c2-3.5 5.5-3.5 5-1.3-.4 1.4-3 1.3-5 1.3z'] },
  bell: { paths: ['M12 3.5v1.5', 'M12 5c-4 0-5.5 3.2-5.5 7.5 0 2.4-1 3.8-2 4.8h15c-1-1-2-2.4-2-4.8C17.5 8.2 16 5 12 5z', 'M10 19.8a2 2 0 0 0 4 0'] },
  home: { paths: ['M3.5 11.5L12 4l8.5 7.5', 'M6 9.5v10h12v-10', 'M10 19.5v-5.5h4v5.5'] },
}

const props = defineProps({
  name: { type: String, required: true },
  size: { type: [Number, String], default: 20 },
  strokeWidth: { type: [Number, String], default: 1.6 },
  /** Provide a label only when the icon carries meaning on its own; otherwise it is hidden from screen readers. */
  label: { type: String, default: '' },
})

const icon = computed(() => ICONS[props.name] ?? null)
</script>

<template>
  <svg
    v-if="icon"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    :fill="icon.fill ? 'currentColor' : 'none'"
    :stroke="icon.fill ? 'none' : 'currentColor'"
    :stroke-width="strokeWidth"
    stroke-linecap="round"
    stroke-linejoin="round"
    :role="label ? 'img' : undefined"
    :aria-label="label || undefined"
    :aria-hidden="label ? undefined : 'true'"
    focusable="false"
    class="shrink-0"
  >
    <path v-for="(d, index) in icon.paths" :key="index" :d="d" />
  </svg>
</template>
