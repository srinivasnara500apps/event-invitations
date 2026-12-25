<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { gsap } from '@/utils/gsap'
import { motionQueries } from '@/utils/motion'
import GaneshaArt from '@/components/ui/GaneshaArt.vue'
import EventEmblem from '@/components/ui/EventEmblem.vue'
import BlessingPicture from '@/components/ui/BlessingPicture.vue'
import CornerFlourish from '@/components/ui/CornerFlourish.vue'
import BaseIcon from '@/components/ui/BaseIcon.vue'
import CoupleNames from '@/components/ui/CoupleNames.vue'

/**
 * The top of the invitation. With a blessing, Lord Ganesha (remover of obstacles) is invoked first, as on
 * every Telugu subhalekha; without one (birthdays and other occasions start without it), the event type's
 * emblem takes his place. An uploaded picture (`blessings.image`: the temple's deity, a family deity) replaces
 * the drawing or the emblem. Then the names, the occasion and the date.
 * The intro plays when `active` becomes true, i.e. once the entrance doors have opened.
 */
const props = defineProps({
  blessings: { type: Object, default: null },
  eventType: { type: String, default: 'wedding' },
  /** The couple (two names) or the host (one). */
  names: { type: Array, default: () => [] },
  /** Shown above a host's name: "1st Birthday", "Gruhapravesam". Weddings leave it empty. */
  occasion: { type: String, default: '' },
  dateLabel: { type: String, default: '' },
  active: { type: Boolean, default: false },
})

const hasBlessing = computed(() => Boolean(props.blessings?.deity || props.blessings?.deityTelugu))
const picture = computed(() => (props.blessings?.image?.src ? props.blessings.image : null))
const pictureAlt = computed(() => picture.value?.alt || props.blessings?.deity || 'Blessing picture')

const root = ref(null)
let mm = null
let intro = null

onMounted(() => {
  mm = gsap.matchMedia(root.value)
  mm.add(motionQueries.allow, () => {
    intro = gsap
      .timeline({ paused: true })
      .from('[data-ganesha-halo]', { autoAlpha: 0, scale: 0.6, rotation: -40, transformOrigin: '50% 50%', duration: 1.6, ease: 'power3.out' })
      .from('[data-ganesha-figure]', { autoAlpha: 0, y: 14, duration: 1.2, ease: 'power2.out' }, 0.25)
      .from('[data-hero-line]', { autoAlpha: 0, y: 16, duration: 0.9, stagger: 0.14, ease: 'power2.out' }, 0.6)
    if (props.active) intro.play()
    return () => {
      intro = null
    }
  })
})

watch(
  () => props.active,
  (active) => {
    if (active) intro?.play()
  },
)

onBeforeUnmount(() => {
  mm?.revert()
  mm = null
})
</script>

<template>
  <section ref="root" class="surface-ivory relative flex min-h-svh flex-col items-center justify-center overflow-hidden px-6 pt-14 pb-20 text-center">
    <CornerFlourish position="top-left" class="text-gold-500/70" />
    <CornerFlourish position="top-right" class="text-gold-500/70" />

    <template v-if="hasBlessing">
      <p v-if="blessings.deityTelugu" lang="te" class="text-xl text-maroon-600 sm:text-2xl" data-hero-line>{{ blessings.deityTelugu }}</p>

      <BlessingPicture v-if="picture" :src="picture.src" :alt="pictureAlt" class="my-8" />
      <GaneshaArt v-else class="my-4 w-48 drop-shadow-[0_10px_18px_rgba(122,85,32,0.25)] sm:w-60" :label="blessings.deity ? `Lord Ganesha — ${blessings.deity}` : 'Lord Ganesha'" />

      <p v-if="blessings.deity" class="font-display text-xs font-semibold tracking-[0.35em] text-gold-600 uppercase" data-hero-line>
        {{ blessings.deity }}
      </p>
      <p v-if="blessings.auspiciousTelugu" lang="te" class="mt-4 text-lg text-maroon-700 sm:text-xl" data-hero-line>
        {{ blessings.auspiciousTelugu }}
      </p>
      <p v-if="blessings.auspicious" class="text-sm text-ink-soft italic" data-hero-line>{{ blessings.auspicious }}</p>
    </template>
    <BlessingPicture v-else-if="picture" :src="picture.src" :alt="pictureAlt" class="mt-6 mb-4" />
    <EventEmblem v-else :type="eventType" class="mb-2 w-44 drop-shadow-[0_10px_18px_rgba(122,85,32,0.2)] sm:w-56" />

    <div v-if="names.length" class="mt-8" data-hero-line>
      <p v-if="occasion" class="mb-3 font-display text-sm font-semibold tracking-[0.3em] text-gold-600 uppercase">{{ occasion }}</p>
      <CoupleNames :names="names" class="text-[2.6rem] text-maroon-700 sm:text-5xl" />
      <p v-if="dateLabel" class="mt-2 font-display text-xs font-semibold tracking-[0.3em] text-gold-600 uppercase">
        {{ dateLabel }}
      </p>
    </div>

    <div class="absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center text-gold-600" data-hero-line aria-hidden="true">
      <span class="font-display text-[0.6rem] tracking-[0.35em] uppercase">Scroll</span>
      <BaseIcon name="chevron-down" :size="18" class="scroll-cue" />
    </div>
  </section>
</template>

<style scoped>
.scroll-cue {
  animation: scroll-cue 2.2s ease-in-out infinite;
}

@keyframes scroll-cue {
  0%,
  100% {
    transform: translateY(0);
    opacity: 0.6;
  }
  50% {
    transform: translateY(5px);
    opacity: 1;
  }
}
</style>
