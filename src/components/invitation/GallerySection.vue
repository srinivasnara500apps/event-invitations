<script setup>
import { defineAsyncComponent, h } from 'vue'
import SectionHeading from '@/components/ui/SectionHeading.vue'
import TempleBorder from '@/components/ui/TempleBorder.vue'

defineProps({
  images: { type: Array, required: true },
  eyebrow: { type: String, default: 'Our journey' },
})

/**
 * The gallery (and Swiper with it) is downloaded separately, so the entrance and the top of the
 * invitation appear sooner on slow mobile connections. Failed downloads are retried twice.
 */
const PhotoGallery = defineAsyncComponent({
  loader: () => import('@/components/gallery/PhotoGallery.vue'),
  delay: 150,
  timeout: 20000,
  loadingComponent: {
    render: () => h('p', { class: 'gallery-status', role: 'status' }, 'Loading photos…'),
  },
  errorComponent: {
    render: () =>
      h('p', { class: 'gallery-status', role: 'alert' }, 'Photos could not be loaded. Please check your connection and reopen the invitation.'),
  },
  onError(error, retry, fail, attempts) {
    if (attempts <= 2) setTimeout(retry, 800 * attempts)
    else fail()
  },
})
</script>

<template>
  <section class="surface-maroon" aria-labelledby="gallery-title">
    <TempleBorder />
    <div class="py-16 sm:py-20">
      <div class="px-6">
        <SectionHeading heading-id="gallery-title" tone="dark" telugu="మధుర జ్ఞాపకాలు" :eyebrow="eyebrow" title="Moments to Cherish" />
      </div>
      <div class="gallery-slot mt-8" data-reveal="fade-up">
        <PhotoGallery :images="images" />
      </div>
    </div>
    <TempleBorder flip />
  </section>
</template>

<style scoped>
/* Reserve the carousel's height so nothing below jumps when it arrives. */
.gallery-slot {
  min-height: calc(min(72vw, 20rem) * 1.25 + 9.5rem);
}

.gallery-slot :deep(.gallery-status) {
  padding: 4rem 1.5rem;
  text-align: center;
  font-family: var(--font-display);
  font-size: 0.7rem;
  letter-spacing: 0.25em;
  text-transform: uppercase;
  color: rgb(241 227 188 / 0.75);
}
</style>
