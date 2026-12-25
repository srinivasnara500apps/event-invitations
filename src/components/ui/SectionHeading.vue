<script setup>
import OrnamentDivider from './OrnamentDivider.vue'

defineProps({
  title: { type: String, required: true },
  eyebrow: { type: String, default: '' },
  /** Optional Telugu line shown above the English title. */
  telugu: { type: String, default: '' },
  /** 'light' for ivory sections, 'dark' for maroon sections. */
  tone: { type: String, default: 'light' },
  as: { type: String, default: 'h2' },
  /** Id placed on the heading element itself, for `aria-labelledby` on the section. */
  headingId: { type: String, default: undefined },
})
</script>

<template>
  <header class="flex flex-col items-center text-center" data-reveal="fade-up">
    <p
      v-if="telugu"
      lang="te"
      class="mb-1 text-xl"
      :class="tone === 'dark' ? 'text-gold-300' : 'text-maroon-600'"
    >
      {{ telugu }}
    </p>
    <p
      v-if="eyebrow"
      class="mb-2 font-display text-[0.68rem] font-semibold tracking-[0.32em] uppercase"
      :class="tone === 'dark' ? 'text-gold-300/80' : 'text-gold-600'"
    >
      {{ eyebrow }}
    </p>
    <component
      :is="as"
      :id="headingId"
      class="font-display text-[1.7rem] leading-tight font-semibold sm:text-4xl"
      :class="tone === 'dark' ? 'text-gold-foil' : 'text-maroon-700'"
    >
      {{ title }}
    </component>
    <OrnamentDivider class="mx-auto mt-4" :class="tone === 'dark' ? 'text-gold-400' : 'text-gold-500'" />
  </header>
</template>
