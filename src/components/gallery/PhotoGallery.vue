<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Swiper from 'swiper'
import { A11y, EffectCoverflow, Keyboard, Navigation, Pagination } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/effect-coverflow'
import 'swiper/css/pagination'
import ImageLightbox from './ImageLightbox.vue'
import BaseIcon from '@/components/ui/BaseIcon.vue'
import { prefersReducedMotion } from '@/utils/motion'
import { ScrollTrigger } from '@/utils/gsap'

/**
 * Swipeable photo gallery with category filters and a full-screen viewer.
 * Images come from invitation data (`{ id, src, alt, caption, category, width, height }`), so any
 * host (local files today, a CDN later) works without touching this component.
 */
const props = defineProps({
  images: { type: Array, required: true },
})

const CATEGORY_LABELS = {
  all: 'All',
  couple: 'Couple',
  bride: 'Bride',
  groom: 'Groom',
  prewedding: 'Pre-Wedding',
  family: 'Family',
  event: 'Highlights',
}

const activeCategory = ref('all')
const categories = computed(() => {
  const present = new Set(props.images.map((image) => image.category))
  return Object.keys(CATEGORY_LABELS).filter((key) => key === 'all' || present.has(key))
})
const visibleImages = computed(() =>
  activeCategory.value === 'all' ? props.images : props.images.filter((image) => image.category === activeCategory.value),
)

const swiperEl = ref(null)
const paginationEl = ref(null)
const prevEl = ref(null)
const nextEl = ref(null)
const lightboxIndex = ref(null)
let swiper = null

onMounted(() => {
  swiper = new Swiper(swiperEl.value, {
    modules: [A11y, EffectCoverflow, Keyboard, Navigation, Pagination],
    effect: 'coverflow',
    centeredSlides: true,
    slidesPerView: 'auto',
    grabCursor: true,
    speed: prefersReducedMotion() ? 0 : 650,
    coverflowEffect: { rotate: 0, stretch: 0, depth: 160, scale: 0.92, modifier: 1, slideShadows: false },
    pagination: { el: paginationEl.value, clickable: true, dynamicBullets: true },
    navigation: { prevEl: prevEl.value, nextEl: nextEl.value },
    keyboard: { enabled: true, onlyInViewport: true },
    a11y: {
      prevSlideMessage: 'Previous photo',
      nextSlideMessage: 'Next photo',
      slideLabelMessage: 'Photo {{index}} of {{slidesLength}}',
    },
    lazyPreloadPrevNext: 1,
    watchSlidesProgress: true,
  })
  // This component is loaded on demand; re-measure scroll triggers below it once it is in place.
  ScrollTrigger.refresh()
})

onBeforeUnmount(() => {
  swiper?.destroy(true, true)
  swiper = null
})

watch(visibleImages, async () => {
  await nextTick()
  if (!swiper) return
  // Vue re-rendered the slides; let Swiper re-measure them and restart from the first photo.
  swiper.update()
  swiper.slideTo(0, 0)
  swiper.pagination?.render()
  swiper.pagination?.update()
})

function onSlideClick(index) {
  if (!swiper || index === swiper.activeIndex) {
    lightboxIndex.value = index
  } else {
    swiper.slideTo(index)
  }
}

async function closeLightbox(lastIndex) {
  const index = Number.isInteger(lastIndex) ? lastIndex : 0
  lightboxIndex.value = null
  // Keep the carousel in step with whatever photo the guest finished on…
  swiper?.slideTo(index, 0)
  // …and return keyboard focus there once the viewer has unmounted.
  await nextTick()
  swiperEl.value?.querySelectorAll('[data-gallery-open]')[index]?.focus({ preventScroll: true })
}
</script>

<template>
  <div class="photo-gallery">
    <div class="photo-gallery__filters" role="group" aria-label="Filter photos">
      <button
        v-for="key in categories"
        :key="key"
        type="button"
        class="photo-gallery__chip"
        :class="{ 'is-active': activeCategory === key }"
        :aria-pressed="activeCategory === key"
        :data-gallery-filter="key"
        @click="activeCategory = key"
      >
        {{ CATEGORY_LABELS[key] }}
      </button>
    </div>

    <div class="relative mt-8">
      <div ref="swiperEl" class="swiper photo-gallery__swiper">
        <div class="swiper-wrapper">
          <div v-for="(image, index) in visibleImages" :key="image.id" class="swiper-slide photo-gallery__slide">
            <button
              type="button"
              class="photo-gallery__open"
              :aria-label="`View ${image.caption || image.alt} in full screen`"
              data-gallery-open
              @click="onSlideClick(index)"
            >
              <img
                :src="image.thumb || image.src"
                :alt="image.alt"
                :width="image.width"
                :height="image.height"
                loading="lazy"
                decoding="async"
                class="photo-gallery__img"
              />
              <span class="swiper-lazy-preloader" />
              <span v-if="image.caption" class="photo-gallery__caption">{{ image.caption }}</span>
              <span class="photo-gallery__zoom" aria-hidden="true"><BaseIcon name="expand" :size="16" /></span>
            </button>
          </div>
        </div>
      </div>

      <button ref="prevEl" type="button" class="photo-gallery__nav photo-gallery__nav--prev" aria-label="Previous photo">
        <BaseIcon name="chevron-left" :size="22" />
      </button>
      <button ref="nextEl" type="button" class="photo-gallery__nav photo-gallery__nav--next" aria-label="Next photo">
        <BaseIcon name="chevron-right" :size="22" />
      </button>
      <div ref="paginationEl" class="photo-gallery__pagination" />
    </div>

    <ImageLightbox v-if="lightboxIndex !== null" :images="visibleImages" :start-index="lightboxIndex" @close="closeLightbox" />
  </div>
</template>

<style scoped>
.photo-gallery__filters {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5rem;
  max-width: 42rem;
  margin-inline: auto;
  padding: 0 1rem;
}

.photo-gallery__chip {
  flex: none;
  min-height: 2.5rem;
  padding: 0.45rem 1rem;
  border: 1px solid rgb(212 175 95 / 0.5);
  border-radius: 999px;
  color: var(--color-gold-200);
  font-family: var(--font-display);
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  transition:
    background-color 200ms,
    color 200ms;
}

.photo-gallery__chip.is-active {
  background: linear-gradient(180deg, #e4c989, #b8893b);
  border-color: transparent;
  color: var(--color-maroon-900);
}

.photo-gallery__swiper {
  padding-bottom: 3rem;
  --swiper-preloader-color: var(--color-gold-300);
}

.photo-gallery__slide {
  width: min(72vw, 20rem);
}

.photo-gallery__open {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 4 / 5;
  overflow: hidden;
  border-radius: 1rem;
  border: 1px solid rgb(212 175 95 / 0.55);
  background: color-mix(in srgb, var(--color-maroon-950) 60%, transparent);
  box-shadow: 0 24px 40px -24px rgb(0 0 0 / 0.8);
  cursor: zoom-in;
}

.photo-gallery__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.photo-gallery__caption {
  position: absolute;
  inset: auto 0 0;
  padding: 2.5rem 1rem 0.9rem;
  background: linear-gradient(180deg, transparent, rgb(30 6 10 / 0.85));
  color: var(--color-gold-100);
  font-size: 1.05rem;
  font-style: italic;
  text-align: left;
  opacity: 0;
  transition: opacity 400ms;
}

.photo-gallery__zoom {
  position: absolute;
  top: 0.75rem;
  right: 0.75rem;
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border-radius: 50%;
  background: rgb(30 6 10 / 0.55);
  color: var(--color-gold-200);
  opacity: 0;
  transition: opacity 400ms;
}

.swiper-slide-active .photo-gallery__caption,
.swiper-slide-active .photo-gallery__zoom {
  opacity: 1;
}

.photo-gallery__pagination {
  position: absolute;
  bottom: 0.5rem;
  left: 50%;
  transform: translateX(-50%);
  --swiper-pagination-color: var(--color-gold-300);
  --swiper-pagination-bullet-inactive-color: var(--color-gold-200);
  --swiper-pagination-bullet-inactive-opacity: 0.35;
}

.photo-gallery__nav {
  position: absolute;
  top: calc(50% - 1.5rem);
  z-index: 2;
  display: none;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 50%;
  border: 1px solid rgb(212 175 95 / 0.6);
  background: color-mix(in srgb, var(--color-maroon-950) 70%, transparent);
  color: var(--color-gold-200);
  transform: translateY(-50%);
}

.photo-gallery__nav.swiper-button-disabled {
  opacity: 0.35;
  pointer-events: none;
}

.photo-gallery__nav--prev {
  left: max(1rem, calc(50% - 22rem));
}

.photo-gallery__nav--next {
  right: max(1rem, calc(50% - 22rem));
}

@media (min-width: 640px) {
  .photo-gallery__nav {
    display: grid;
  }
}
</style>
