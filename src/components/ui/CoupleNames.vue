<script setup>
/** The couple's names stacked as on a printed subhalekha: groom, ampersand, bride. */
defineProps({
  groom: { type: String, required: true },
  bride: { type: String, required: true },
  as: { type: String, default: 'p' },
})
</script>

<template>
  <component :is="as" class="font-script leading-[1.05]">
    <span class="block">{{ groom }}</span>
    <span class="block py-1 text-[0.55em] text-gold-500" aria-hidden="true">&amp;</span>
    <span class="sr-only">and</span>
    <span class="block">{{ bride }}</span>
  </component>
</template>
