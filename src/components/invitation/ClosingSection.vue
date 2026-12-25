<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { gsap, ScrollTrigger } from '@/utils/gsap'
import { buildWhatsAppUrl, openExternal } from '@/utils/links'
import PetalShower from '@/components/ui/PetalShower.vue'
import OrnamentDivider from '@/components/ui/OrnamentDivider.vue'
import TempleBorder from '@/components/ui/TempleBorder.vue'
import BaseIcon from '@/components/ui/BaseIcon.vue'
import CoupleNames from '@/components/ui/CoupleNames.vue'

const props = defineProps({
  closing: { type: Object, required: true },
  /** The couple (two names) or the host (one). */
  names: { type: Array, required: true },
  /** Shown above a host's name: "1st Birthday". Weddings leave it empty. */
  occasion: { type: String, default: '' },
  /** Opening words of the shared message: "Sai Krishna & Sri Lakshmi", "1st Birthday · Aarav". */
  shareText: { type: String, required: true },
  /** Petals or confetti for the final shower (src/config/eventThemes.js). */
  petalPalette: { type: Array, default: undefined },
  dateLabel: { type: String, default: '' },
  shareTitle: { type: String, default: 'Invitation' },
  /** Address to share; defaults to the current page. Previews pass the public link instead. */
  shareUrl: { type: String, default: '' },
})

const root = ref(null)
const petals = ref(null)
const shareStatus = ref('')
let ctx = null

onMounted(() => {
  ctx = gsap.context(() => {
    // A last, gentle shower of petals the first time the guest reaches the end.
    ScrollTrigger.create({
      trigger: root.value,
      start: 'top 55%',
      once: true,
      onEnter: () => petals.value?.burst({ count: 16 }),
    })
  }, root.value)
})

onBeforeUnmount(() => {
  ctx?.revert()
  ctx = null
})

async function share() {
  const url = props.shareUrl || `${window.location.origin}${window.location.pathname}`
  const text = `${[props.shareText, props.dateLabel].filter(Boolean).join(' · ')}. You are warmly invited!`
  shareStatus.value = ''

  if (navigator.share) {
    try {
      await navigator.share({ title: props.shareTitle, text, url })
      return
    } catch (error) {
      if (error?.name === 'AbortError') return // guest closed the share sheet
      console.warn('[share] Web Share failed, falling back to WhatsApp:', error)
    }
  }

  openExternal(buildWhatsAppUrl({ message: `${text}\n${url}` }))
  shareStatus.value = 'Opening WhatsApp…'
}
</script>

<template>
  <section ref="root" class="surface-maroon relative overflow-hidden text-center" aria-labelledby="closing-title">
    <TempleBorder />
    <div class="mx-auto max-w-xl px-6 pt-16 pb-28 sm:pt-20">
      <p v-if="closing.telugu" lang="te" class="text-gold-foil text-2xl leading-[1.9] sm:text-3xl" data-reveal="fade-up">
        {{ closing.telugu }}
      </p>
      <p v-if="closing.translation" class="mt-3 text-lg text-gold-100/85 italic" data-reveal="fade-up">{{ closing.translation }}</p>

      <OrnamentDivider class="mx-auto mt-8 text-gold-400" data-reveal="fade" />

      <p class="mt-8 font-display text-[0.7rem] font-semibold tracking-[0.35em] text-gold-300 uppercase" data-reveal="fade-up">
        {{ closing.signoff || 'With love' }}
      </p>
      <p v-if="occasion" class="mt-3 font-display text-xs font-semibold tracking-[0.3em] text-gold-300 uppercase" data-reveal="fade-up">
        {{ occasion }}
      </p>
      <CoupleNames id="closing-title" as="h2" :names="names" class="mt-3 text-5xl text-gold-200 sm:text-6xl" data-reveal="zoom" />
      <p v-if="dateLabel" class="mt-3 font-display text-xs font-semibold tracking-[0.3em] text-gold-300 uppercase" data-reveal="fade-up">
        {{ dateLabel }}
      </p>
      <p v-if="closing.hashtag" class="mt-4 text-lg text-gold-200/80" data-reveal="fade-up">{{ closing.hashtag }}</p>

      <button type="button" class="share-button mt-10" data-reveal="fade-up" data-share @click="share">
        <BaseIcon name="share" :size="18" />
        Share Invitation
      </button>
      <p class="mt-2 min-h-6 text-sm text-gold-200/80" role="status">{{ shareStatus }}</p>
    </div>
    <PetalShower ref="petals" :palette="petalPalette" />
  </section>
</template>

<style scoped>
.share-button {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  min-height: 3rem;
  padding: 0.75rem 1.6rem;
  border-radius: 999px;
  background: linear-gradient(180deg, #e4c989, #b8893b);
  color: var(--color-maroon-900);
  font-family: var(--font-display);
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  box-shadow: 0 12px 26px -12px rgb(0 0 0 / 0.6);
  transition: transform 200ms var(--ease-ceremonial);
}

.share-button:active {
  transform: scale(0.97);
}
</style>
