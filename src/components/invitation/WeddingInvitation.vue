<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watchEffect } from 'vue'
import { ScrollTrigger } from '@/utils/gsap'
import { getDateParts } from '@/utils/date'
import { appConfig } from '@/config/app.config'
import { themeFor } from '@/config/eventThemes'
import { calendarTitle, describeEvent, honoreeLine, honoreeNames, occasionPhrase, occasionTitle } from '../../../server/lib/eventTypes.js'
import { useScrollLock } from '@/composables/useScrollLock'
import { useScrollReveal } from '@/composables/useScrollReveal'
import EntranceScreen from '@/components/entrance/EntranceScreen.vue'
import BackgroundMusic from '@/components/music/BackgroundMusic.vue'
import PetalShower from '@/components/ui/PetalShower.vue'
import GaneshaSection from './GaneshaSection.vue'
import SlokamSection from './SlokamSection.vue'
import InvitationHeading from './InvitationHeading.vue'
import CoupleSection from './CoupleSection.vue'
import HostSection from './HostSection.vue'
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
 * The event type (wedding, birthday, housewarming, temple, other) picks the entrance scene, the colours
 * (data-event-theme, see src/styles/main.css) and the wording (src/config/eventThemes.js).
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
const isWedding = computed(() => w.value.eventType === 'wedding')
const theme = computed(() => themeFor(w.value))
const dateOptions = computed(() => ({ timeZone: w.value.timeZone, locale: w.value.locale }))
/** ["Sai Krishna", "Sri Lakshmi"] for a wedding, ["Aarav"] for a birthday. */
const names = computed(() => honoreeNames(w.value))
const namesLine = computed(() => honoreeLine(w.value))
/** "1st Birthday", "Gruhapravesam"; weddings show the couple without a title. */
const occasion = computed(() => (isWedding.value ? '' : occasionTitle(w.value)))
const shareText = computed(() => (occasion.value ? `${occasion.value} · ${namesLine.value}` : namesLine.value))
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

// The page background (seen when a phone overscrolls) takes the theme's paper colour too.
watchEffect(() => {
  document.documentElement.dataset.eventTheme = w.value.eventType
})
onBeforeUnmount(() => {
  delete document.documentElement.dataset.eventTheme
})
</script>

<template>
  <div class="wedding-invitation" :data-event-theme="w.eventType">
    <EntranceScreen
      v-if="!isOpen"
      :event-type="w.eventType"
      :welcome-telugu="w.entrance?.welcomeTelugu"
      :heading="w.entrance?.heading"
      :cta="w.entrance?.cta"
      :names="namesLine"
      @open-start="onOpenStart"
      @reveal="isRevealed = true"
      @opened="onOpened"
    />

    <main ref="mainEl" :inert="!isOpen" data-invitation-main>
      <GaneshaSection
        :blessings="w.blessings"
        :event-type="w.eventType"
        :names="names"
        :occasion="occasion"
        :date-label="dateLabel"
        :active="isRevealed"
      />
      <SlokamSection v-if="w.slokam" :slokam="w.slokam" />
      <InvitationHeading v-if="w.invitation" :invitation="w.invitation" />
      <CoupleSection v-if="isWedding" :groom="w.groom" :bride="w.bride" />
      <HostSection v-else :host="w.host" :occasion="occasion" />
      <MuhurthamSection
        :muhurtham="w.muhurtham"
        :time-zone="w.timeZone"
        :time-zone-label="w.timeZoneLabel"
        :locale="w.locale"
        :event-title="calendarTitle(w)"
        :event-location="venueLocation"
        :eyebrow="theme.momentEyebrow"
        :ritual-label="theme.ritualLabel"
      />
      <CountdownSection :target="w.muhurtham.datetime" :duration-minutes="w.muhurtham.durationMinutes" :theme="theme" />
      <FunctionsSection
        v-if="w.functions.length"
        :functions="w.functions"
        :time-zone="w.timeZone"
        :time-zone-label="w.timeZoneLabel"
        :locale="w.locale"
        :theme="theme"
      />
      <VenueSection v-if="w.venue" :venue="w.venue" />
      <GallerySection v-if="w.gallery.length" :images="w.gallery" :eyebrow="theme.galleryEyebrow" />
      <FamilyMessageSection v-if="w.familyMessage" :family-message="w.familyMessage" />
      <RsvpSection
        v-if="w.rsvp?.contacts.length"
        :rsvp="w.rsvp"
        :occasion="occasionPhrase(w)"
        :note-placeholder="theme.rsvpNote"
        :date-label="dateLabel"
        :time-zone="w.timeZone"
        :locale="w.locale"
      />
      <ClosingSection
        :closing="w.closing"
        :names="names"
        :occasion="occasion"
        :share-text="shareText"
        :petal-palette="theme.petals"
        :date-label="dateLabel"
        :share-title="describeEvent(w).title"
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
    <PetalShower ref="petals" :palette="theme.petals" />
  </div>
</template>
