<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { ScrollTrigger } from '@/utils/gsap'
import { getDateParts } from '@/utils/date'
import { appConfig } from '@/config/app.config'
import { useScrollLock } from '@/composables/useScrollLock'
import { useScrollReveal } from '@/composables/useScrollReveal'
import EntranceScreen from '@/components/entrance/EntranceScreen.vue'
import BackgroundMusic from '@/components/music/BackgroundMusic.vue'
import PetalShower from '@/components/ui/PetalShower.vue'
import GaneshaSection from './GaneshaSection.vue'
import SlokamSection from './SlokamSection.vue'
import InvitationHeading from './InvitationHeading.vue'
import CoupleSection from './CoupleSection.vue'
import MuhurthamSection from './MuhurthamSection.vue'
import CountdownSection from './CountdownSection.vue'
import FunctionsSection from './FunctionsSection.vue'
import VenueSection from './VenueSection.vue'
import GallerySection from './GallerySection.vue'
import FamilyMessageSection from './FamilyMessageSection.vue'
import RsvpSection from './RsvpSection.vue'
import ClosingSection from './ClosingSection.vue'

/**
 * Orchestrates one invitation: entrance → music + petals → the scrolling invitation.
 * Every section is data-driven; optional sections disappear when their data is absent.
 */
const props = defineProps({
  wedding: { type: Object, required: true },
  /** Passed to the closing section's Share button (previews share the public link, not the private one). */
  shareUrl: { type: String, default: '' },
})

/** 'closed' → 'opening' → 'open' */
const entranceState = ref('closed')
const isOpen = computed(() => entranceState.value === 'open')
/** True once the golden light peaks, so the hero can rise out of it. */
const isRevealed = ref(false)
const mainEl = ref(null)
const music = ref(null)
const petals = ref(null)

useScrollLock(() => !isOpen.value)
useScrollReveal(mainEl)

const w = computed(() => props.wedding)
const dateOptions = computed(() => ({ timeZone: w.value.timeZone, locale: w.value.locale }))
const coupleNames = computed(() => `${w.value.groom.displayName} & ${w.value.bride.displayName}`)
const muhurthamParts = computed(() => getDateParts(w.value.muhurtham.datetime, dateOptions.value))
const dateLabel = computed(() => {
  const p = muhurthamParts.value
  return p ? `${p.weekday}, ${p.day} ${p.month} ${p.year}` : ''
})
const venueLocation = computed(() => [w.value.venue?.name, ...(w.value.venue?.addressLines ?? [])].filter(Boolean).join(', '))

function onOpenStart() {
  entranceState.value = 'opening'
  // Still inside the guest's tap: browsers (iOS Safari especially) only allow audio to start here.
  music.value?.start()
  petals.value?.burst({ count: appConfig.entrance.petalCount, delay: 0.9 })
}

async function onOpened() {
  isRevealed.value = true
  entranceState.value = 'open'
  await nextTick()
  // Scrolling was locked and the entrance removed: recompute every trigger position.
  ScrollTrigger.refresh()
}

onMounted(() => {
  // Web fonts swapping in changes text height, which moves trigger positions.
  document.fonts?.ready.then(() => ScrollTrigger.refresh()).catch(() => {})
})
</script>

<template>
  <div class="wedding-invitation">
    <EntranceScreen
      v-if="!isOpen"
      :welcome-telugu="w.entrance?.welcomeTelugu"
      :heading="w.entrance?.heading"
      :cta="w.entrance?.cta"
      :couple-names="coupleNames"
      @open-start="onOpenStart"
      @reveal="isRevealed = true"
      @opened="onOpened"
    />

    <main ref="mainEl" :inert="!isOpen" data-invitation-main>
      <GaneshaSection v-if="w.blessings" :blessings="w.blessings"
        :groom-name="w.groom.displayName"
        :bride-name="w.bride.displayName"
        :date-label="dateLabel"
        :active="isRevealed"
      />
      <SlokamSection v-if="w.slokam" :slokam="w.slokam" />
      <InvitationHeading v-if="w.invitation" :invitation="w.invitation" />
      <CoupleSection :groom="w.groom" :bride="w.bride" />
      <MuhurthamSection
        :muhurtham="w.muhurtham"
        :time-zone="w.timeZone"
        :time-zone-label="w.timeZoneLabel"
        :locale="w.locale"
        :event-title="`Wedding of ${coupleNames}`"
        :event-location="venueLocation"
      />
      <CountdownSection :target="w.muhurtham.datetime" :duration-minutes="w.muhurtham.durationMinutes" />
      <FunctionsSection
        v-if="w.functions.length"
        :functions="w.functions"
        :time-zone="w.timeZone"
        :time-zone-label="w.timeZoneLabel"
        :locale="w.locale"
      />
      <VenueSection v-if="w.venue" :venue="w.venue" />
      <GallerySection v-if="w.gallery.length" :images="w.gallery" />
      <FamilyMessageSection v-if="w.familyMessage" :family-message="w.familyMessage" />
      <RsvpSection
        v-if="w.rsvp?.contacts.length"
        :rsvp="w.rsvp"
        :couple-names="coupleNames"
        :date-label="dateLabel"
        :time-zone="w.timeZone"
        :locale="w.locale"
      />
      <ClosingSection
        :closing="w.closing"
        :couple-names="coupleNames"
        :groom-name="w.groom.displayName"
        :bride-name="w.bride.displayName"
        :date-label="dateLabel"
        :share-title="w.meta?.title"
        :share-url="shareUrl"
      />
    </main>

    <BackgroundMusic
      v-if="w.music"
      :key="w.music.src"
      ref="music"
      :src="w.music.src"
      :you-tube="w.music.youTube"
      :title="w.music.title"
      :volume="w.music.volume"
      :fade-in-seconds="appConfig.music.fadeInSeconds"
      :visible="entranceState !== 'closed'"
    />
    <PetalShower ref="petals" />
  </div>
</template>
