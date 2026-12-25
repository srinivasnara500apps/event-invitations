<script setup>
import GaneshaArt from './GaneshaArt.vue'
import OrnamentDivider from './OrnamentDivider.vue'

/** Full-page message for "not found" and error states, in the invitation's own style. */
defineProps({
  telugu: { type: String, default: '' },
  title: { type: String, required: true },
  message: { type: String, default: '' },
})
</script>

<template>
  <main class="surface-ivory flex min-h-svh flex-col items-center justify-center px-6 py-16 text-center">
    <GaneshaArt class="w-32 opacity-90" label="" />
    <p v-if="telugu" lang="te" class="mt-4 text-xl text-maroon-600">{{ telugu }}</p>
    <h1 class="mt-2 font-display text-2xl font-semibold text-maroon-700 sm:text-3xl">{{ title }}</h1>
    <OrnamentDivider class="mx-auto mt-4 text-gold-500" variant="simple" />
    <p v-if="message" class="mt-4 max-w-md text-lg text-ink-soft">{{ message }}</p>
    <div class="mt-8 flex flex-col items-center gap-3 sm:flex-row">
      <slot />
    </div>
  </main>
</template>
