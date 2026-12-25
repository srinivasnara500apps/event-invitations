<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import Swiper from 'swiper'
import { A11y, Keyboard, Navigation, Zoom } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/zoom'
import BaseIcon from '@/components/ui/BaseIcon.vue'
import { useScrollLock } from '@/composables/useScrollLock'
import { prefersReducedMotion } from '@/utils/motion'

/**
 * Full-screen photo viewer: swipe between photos, pinch or double-tap to zoom,
 * arrow keys / Esc on desktop. Locks page scroll and restores focus when closed.
 */
const props = defineProps({
  images: { type: Array, required: true },
  startIndex: { type: Number, default: 0 },
})

const emit = defineEmits(['close'])

const dialogEl = ref(null)
const swiperEl = ref(null)
const closeButton = ref(null)
const prevEl = ref(null)
const nextEl = ref(null)
const activeIndex = ref(props.startIndex)
const current = computed(() => props.images[activeIndex.value] ?? null)

let swiper = null
let previouslyFocused = null

useScrollLock(true)

function close() {
  emit('close', activeIndex.value)
}

function onKeydown(event) {
  if (event.key === 'Escape') {
    event.preventDefault()
    close()
    return
  }
  if (event.key !== 'Tab') return

  // Keep keyboard focus inside the dialog.
  const focusable = [...dialogEl.value.querySelectorAll('button:not([disabled])')].filter((el) => el.offsetParent !== null)
  if (!focusable.length) return
  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

onMounted(async () => {
  previouslyFocused = document.activeElement
  await nextTick()

  swiper = new Swiper(swiperEl.value, {
    modules: [A11y, Keyboard, Navigation, Zoom],
    initialSlide: props.startIndex,
    speed: prefersReducedMotion() ? 0 : 450,
    spaceBetween: 16,
    zoom: { maxRatio: 3, toggle: true },
    keyboard: { enabled: true },
    navigation: { prevEl: prevEl.value, nextEl: nextEl.value },
    a11y: {
      prevSlideMessage: 'Previous photo',
      nextSlideMessage: 'Next photo',
      slideLabelMessage: 'Photo {{index}} of {{slidesLength}}',
    },
    lazyPreloadPrevNext: 1,
    on: {
      slideChange(instance) {
        activeIndex.value = instance.activeIndex
      },
      click(instance, event) {
        // Tapping the dark backdrop (not the photo) closes the viewer.
        const isZoomed = (instance.zoom?.scale ?? 1) > 1
        if (event?.target?.tagName !== 'IMG' && !isZoomed) close()
      },
    },
  })

  closeButton.value?.focus({ preventScroll: true })
})

onBeforeUnmount(() => {
  swiper?.destroy(true, true)
  swiper = null
  // Fallback only: the opener may set a more precise focus target after this unmounts.
  if (previouslyFocused instanceof HTMLElement && previouslyFocused !== document.body) {
    previouslyFocused.focus({ preventScroll: true })
  }
})
</script>

<template>
  <Teleport to="body">
    <Transition name="lightbox" appear>
      <div
        ref="dialogEl"
        class="lightbox"
        role="dialog"
        aria-modal="true"
        aria-label="Photo viewer"
        data-lightbox
        @keydown="onKeydown"
      >
        <div class="lightbox__bar">
          <p class="lightbox__counter" aria-live="polite">{{ activeIndex + 1 }} / {{ images.length }}</p>
          <button ref="closeButton" type="button" class="lightbox__button" aria-label="Close photo viewer" data-lightbox-close @click="close">
            <BaseIcon name="close" :size="22" />
          </button>
        </div>

        <div ref="swiperEl" class="swiper lightbox__swiper">
          <div class="swiper-wrapper">
            <div v-for="image in images" :key="image.id" class="swiper-slide lightbox__slide">
              <div class="swiper-zoom-container">
                <img :src="image.src" :alt="image.alt" :width="image.width" :height="image.height" loading="lazy" decoding="async" />
              </div>
              <span class="swiper-lazy-preloader swiper-lazy-preloader-white" />
            </div>
          </div>
        </div>

        <button ref="prevEl" type="button" class="lightbox__button lightbox__nav lightbox__nav--prev" aria-label="Previous photo">
          <BaseIcon name="chevron-left" :size="24" />
        </button>
        <button ref="nextEl" type="button" class="lightbox__button lightbox__nav lightbox__nav--next" aria-label="Next photo">
          <BaseIcon name="chevron-right" :size="24" />
        </button>

        <p v-if="current?.caption" class="lightbox__caption">{{ current.caption }}</p>
        <p class="lightbox__hint" aria-hidden="true">Double-tap or pinch to zoom</p>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.lightbox {
  position: fixed;
  inset: 0;
  z-index: 80;
  display: flex;
  flex-direction: column;
  background: rgb(20 4 7 / 0.96);
  color: var(--color-gold-100);
  overscroll-behavior: contain;
}

.lightbox__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: max(0.75rem, env(safe-area-inset-top)) 0.75rem 0.5rem 1.25rem;
}

.lightbox__counter {
  font-family: var(--font-display);
  font-size: 0.75rem;
  letter-spacing: 0.25em;
  color: var(--color-gold-300);
}

.lightbox__button {
  display: grid;
  place-items: center;
  width: 2.9rem;
  height: 2.9rem;
  border-radius: 50%;
  border: 1px solid rgb(212 175 95 / 0.5);
  background: color-mix(in srgb, var(--color-maroon-900) 60%, transparent);
  color: var(--color-gold-200);
}

.lightbox__swiper {
  flex: 1 1 auto;
  width: 100%;
  min-height: 0;
  --swiper-preloader-color: var(--color-gold-300);
}

.lightbox__slide {
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.lightbox__slide img {
  max-width: min(92vw, 60rem);
  max-height: 100%;
  width: auto;
  height: auto;
  object-fit: contain;
  border-radius: 0.5rem;
}

.lightbox__nav {
  position: absolute;
  top: 50%;
  z-index: 2;
  display: none;
  transform: translateY(-50%);
}

.lightbox__nav.swiper-button-disabled {
  opacity: 0.3;
  pointer-events: none;
}

.lightbox__nav--prev {
  left: 1rem;
}

.lightbox__nav--next {
  right: 1rem;
}

.lightbox__caption {
  padding: 0.75rem 1.5rem 0;
  font-size: 1.15rem;
  font-style: italic;
  text-align: center;
}

.lightbox__hint {
  padding: 0.25rem 1rem max(1rem, env(safe-area-inset-bottom));
  font-family: var(--font-display);
  font-size: 0.6rem;
  letter-spacing: 0.25em;
  text-align: center;
  text-transform: uppercase;
  color: rgb(228 201 137 / 0.55);
}

@media (min-width: 768px) {
  .lightbox__nav {
    display: grid;
  }
}

.lightbox-enter-active {
  transition: opacity 300ms ease;
}

.lightbox-enter-from {
  opacity: 0;
}
</style>
