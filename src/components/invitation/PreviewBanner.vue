<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  /** The wedding's status: draft, review or published. */
  status: { type: String, required: true },
})

const visible = ref(true)
const isLive = computed(() => props.status === 'published')
</script>

<template>
  <!-- Above the entrance doors (z 60), below the photo lightbox (z 80). -->
  <div v-if="visible" class="preview-banner" role="status">
    <span class="preview-banner__dot" :class="{ 'is-live': isLive }" aria-hidden="true" />
    <span>
      <strong>Preview</strong>
      · {{ isLive ? 'This invitation is live' : 'Not published yet' }}
    </span>
    <button type="button" class="preview-banner__close" aria-label="Hide the preview notice" @click="visible = false">
      ×
    </button>
  </div>
</template>

<style scoped>
.preview-banner {
  position: fixed;
  top: calc(env(safe-area-inset-top, 0px) + 0.6rem);
  left: 50%;
  z-index: 70;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  max-width: calc(100vw - 1.5rem);
  transform: translateX(-50%);
  border: 1px solid rgb(228 201 137 / 0.55);
  border-radius: 999px;
  background: color-mix(in srgb, var(--color-maroon-950) 88%, transparent);
  padding: 0.3rem 0.4rem 0.3rem 0.85rem;
  color: #f6ecd0;
  font-family: ui-sans-serif, system-ui, sans-serif;
  font-size: 0.78rem;
  line-height: 1.2;
  white-space: nowrap;
  box-shadow: 0 6px 20px rgb(0 0 0 / 0.3);
  backdrop-filter: blur(6px);
}

.preview-banner__dot {
  width: 0.5rem;
  height: 0.5rem;
  flex: none;
  border-radius: 50%;
  background: #f0a83a;
}

.preview-banner__dot.is-live {
  background: #5cc27a;
}

.preview-banner__close {
  display: grid;
  width: 1.6rem;
  height: 1.6rem;
  place-items: center;
  border-radius: 50%;
  color: inherit;
  font-size: 1.1rem;
  line-height: 1;
}

.preview-banner__close:hover,
.preview-banner__close:focus-visible {
  background: rgb(255 255 255 / 0.12);
}
</style>
