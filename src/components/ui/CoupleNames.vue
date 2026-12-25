<script setup>
/**
 * Names in script as on a printed invitation: a couple stacked as groom, ampersand, bride;
 * a single name (the birthday person, the hosts, the temple) on its own.
 */
defineProps({
  names: { type: Array, required: true },
  as: { type: String, default: 'p' },
})
</script>

<template>
  <component :is="as" class="font-script leading-[1.05]">
    <template v-if="names.length === 2">
      <span class="block">{{ names[0] }}</span>
      <span class="block py-1 text-[0.55em] text-gold-500" aria-hidden="true">&amp;</span>
      <span class="sr-only">and</span>
      <span class="block">{{ names[1] }}</span>
    </template>
    <span v-else class="block">{{ names.join(' & ') }}</span>
  </component>
</template>
