<script setup>
import { ref, watch } from 'vue'

/**
 * <img> with a graceful fallback: while loading it fades in, and if the source is missing or
 * fails it shows a decorative placeholder (keeping the alt text available to screen readers).
 */
const props = defineProps({
  src: { type: String, default: '' },
  alt: { type: String, required: true },
  width: { type: [Number, String], default: undefined },
  height: { type: [Number, String], default: undefined },
  loading: { type: String, default: 'lazy' },
  fetchpriority: { type: String, default: undefined },
  imgClass: { type: [String, Array, Object], default: '' },
})

const emit = defineEmits(['load', 'error'])

const loaded = ref(false)
const failed = ref(false)

watch(
  () => props.src,
  () => {
    loaded.value = false
    failed.value = false
  },
)

function onLoad(event) {
  loaded.value = true
  emit('load', event)
}

function onError(event) {
  failed.value = true
  emit('error', event)
}
</script>

<template>
  <div class="relative overflow-hidden">
    <img
      v-if="src && !failed"
      :src="src"
      :alt="alt"
      :width="width"
      :height="height"
      :loading="loading"
      :fetchpriority="fetchpriority"
      decoding="async"
      class="transition-opacity duration-700"
      :class="[imgClass, loaded ? 'opacity-100' : 'opacity-0']"
      @load="onLoad"
      @error="onError"
    />
    <div
      v-if="!src || failed"
      class="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-b from-ivory-200 to-gold-200 p-4 text-center text-gold-600"
      role="img"
      :aria-label="alt"
    >
      <svg viewBox="0 0 24 24" class="h-8 w-8" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true">
        <path d="M12 3c3 3 3 9 0 13-3-4-3-10 0-13z" />
        <path d="M12 16c-4-.6-7.5-3.2-9-7 4 0 7.2 2.8 9 7zM12 16c4-.6 7.5-3.2 9-7-4 0-7.2 2.8-9 7z" />
        <path d="M6 20h12" />
      </svg>
      <span class="font-display text-[0.6rem] tracking-[0.25em] uppercase">Photo coming soon</span>
    </div>
    <slot />
  </div>
</template>
