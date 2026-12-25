<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { gsap } from '@/utils/gsap'
import { prefersReducedMotion } from '@/utils/motion'
import { EVENT_THEMES } from '@/config/eventThemes'
import { DEFAULT_EVENT_TYPE } from '../../../server/lib/eventTypes.js'
import DoorLeaf from './DoorLeaf.vue'
import { ENTRANCE_SCENES, sideProps } from './scenes'
import OrnamentDivider from '@/components/ui/OrnamentDivider.vue'

/**
 * Full-screen entrance, dressed for the event type (see ./scenes.js): carved wedding doors under a
 * mango-leaf thoranam, a new home's door between banana plants, temple gates under a gopuram, a
 * birthday present with balloons, or grand ivory doors with flowers and fairy lights.
 * One tap opens the doors in 3D and hands over to the invitation.
 *
 * Events:
 *  - `open-start`: emitted synchronously inside the tap, so the parent can start audio (iOS requires a gesture).
 *  - `reveal`: the golden light is at its peak; content behind can begin its own entrance.
 *  - `opened`: the animation has finished and the entrance can be removed.
 */
const props = defineProps({
  /** One of EVENT_TYPES (server/lib/eventTypes.js). */
  eventType: { type: String, default: DEFAULT_EVENT_TYPE },
  welcomeTelugu: { type: String, default: '' },
  heading: { type: String, default: 'A Beautiful Celebration Awaits You' },
  cta: { type: String, default: 'Tap to Open the Invitation' },
  /** The couple's or the host's names, shown under the heading. */
  names: { type: String, default: '' },
})

const type = computed(() => (ENTRANCE_SCENES[props.eventType] ? props.eventType : DEFAULT_EVENT_TYPE))
const scene = computed(() => ENTRANCE_SCENES[type.value])
const label = computed(() => EVENT_THEMES[type.value].entranceLabel)

const emit = defineEmits(['open-start', 'reveal', 'opened'])

/** 'idle' → 'opening' → 'opened' */
const state = ref('idle')
const root = ref(null)
const ctaButton = ref(null)
let ctx = null

onMounted(() => {
  ctx = gsap.context(() => {
    if (prefersReducedMotion()) return
    gsap.from('[data-entrance-intro]', {
      autoAlpha: 0,
      y: 18,
      duration: 1.1,
      stagger: 0.14,
      ease: 'power2.out',
      delay: 0.15,
    })
    gsap.from('[data-entrance-stage]', { autoAlpha: 0, scale: 0.96, duration: 1.4, ease: 'power2.out' })
  }, root.value)

  ctaButton.value?.focus({ preventScroll: true })
})

onBeforeUnmount(() => {
  ctx?.revert()
  ctx = null
})

function finish() {
  if (state.value === 'opened') return
  state.value = 'opened'
  emit('opened')
}

function buildOpeningTimeline(tl) {
  const q = gsap.utils.selector(root.value)

  tl.to(q('[data-entrance-cta]'), { autoAlpha: 0, y: 14, duration: 0.35, ease: 'power2.in' })
  // A quick rattle of the knockers, as if someone knocked (not every door design has one).
  const rings = q('[data-door-ring]')
  if (rings.length) {
    tl.to(rings, { rotation: 16, svgOrigin: '122 267', duration: 0.09, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 0)
  }
  tl.to(q('[data-entrance-header]'), { autoAlpha: 0, y: -24, duration: 0.8, ease: 'power2.in' }, 0.15)
    .addLabel('open', 0.4)
    // Doors swing inwards, away from the guest, as a home welcomes its visitors.
    .to(q('[data-door="left"]'), { rotationY: 104, duration: 2.2, ease: 'power3.inOut' }, 'open')
    .to(q('[data-door="right"]'), { rotationY: -104, duration: 2.2, ease: 'power3.inOut' }, 'open+=0.08')
    .to(q('[data-door-shade]'), { opacity: 1, duration: 1.7, ease: 'power1.in' }, 'open+=0.2')
    .to(q('[data-door-seam]'), { autoAlpha: 0, duration: 0.4 }, 'open')
    .fromTo(
      q('[data-doorway-glow]'),
      { opacity: 0.6, scale: 0.92 },
      { opacity: 1, scale: 1.12, duration: 1.6, ease: 'power2.out' },
      'open+=0.1',
    )
    .to(q('[data-doorway-rays]'), { opacity: 0.9, duration: 1.6, ease: 'power1.out' }, 'open')
    // Gentle dolly through the doorway.
    .to(q('[data-entrance-stage]'), { scale: 1.16, yPercent: 3, duration: 2.7, ease: 'power2.inOut' }, 'open')
    .to(q('[data-entrance-diya]'), { autoAlpha: 0, duration: 0.8 }, 'open+=0.9')
    // Golden light floods the screen, then the entrance dissolves into the invitation.
    .fromTo(
      q('[data-entrance-flood]'),
      { autoAlpha: 0, scale: 1.15 },
      { autoAlpha: 1, scale: 1, duration: 1.15, ease: 'power2.in' },
      'open+=1.45',
    )
    .add(() => emit('reveal'))
    .to(root.value, { autoAlpha: 0, duration: 0.9, ease: 'power1.out' }, '>-0.05')
}

function open() {
  if (state.value !== 'idle') return
  state.value = 'opening'

  // Must stay synchronous: listeners start background music within this user gesture.
  emit('open-start')

  try {
    ctx.add(() => {
      const tl = gsap.timeline({ onComplete: finish })
      if (prefersReducedMotion()) {
        tl.add(() => emit('reveal')).to(root.value, { autoAlpha: 0, duration: 0.5, ease: 'power1.out' })
      } else {
        buildOpeningTimeline(tl)
      }
    })
  } catch (error) {
    // Never trap the guest behind the doors if an animation fails.
    console.error('[entrance] Opening animation failed:', error)
    emit('reveal')
    finish()
  }
}
</script>

<template>
  <section
    ref="root"
    class="entrance"
    :class="[`entrance--${type}`, { 'is-opening': state !== 'idle' }]"
    :aria-label="label"
    @click="open"
  >
    <div class="entrance__ambient" aria-hidden="true" />

    <header class="entrance__header" data-entrance-header>
      <p v-if="welcomeTelugu" lang="te" class="entrance__welcome" data-entrance-intro>{{ welcomeTelugu }}</p>
      <h1 class="entrance__heading" data-entrance-intro>{{ heading }}</h1>
      <p v-if="names" class="entrance__names" data-entrance-intro>{{ names }}</p>
      <OrnamentDivider class="mx-auto mt-1 text-gold-400/80" data-entrance-intro />
    </header>

    <div class="entrance__stage" data-entrance-stage aria-hidden="true">
      <div class="door-scene">
        <component :is="scene.crown" v-if="scene.crown" class="door-scene__crown" />

        <div class="door-frame">
          <div class="door-frame__lintel">
            <span v-if="scene.mark" lang="te" class="door-frame__mark">{{ scene.mark }}</span>
            <span v-else class="door-frame__medallion" />
          </div>

          <div class="door-frame__body">
            <template v-if="scene.side">
              <component :is="scene.side" class="door-frame__side door-frame__side--left" v-bind="sideProps(scene.side, 'left')" />
              <component :is="scene.side" class="door-frame__side door-frame__side--right" v-bind="sideProps(scene.side, 'right')" />
            </template>

            <div class="doorway">
              <div class="doorway__glow" data-doorway-glow />
              <div class="doorway__rays" data-doorway-rays />
              <DoorLeaf side="left"><component :is="scene.door" /></DoorLeaf>
              <DoorLeaf side="right"><component :is="scene.door" /></DoorLeaf>
              <span class="doorway__seam" data-door-seam />
            </div>

            <component :is="scene.top" v-if="scene.top" class="door-frame__top" />
          </div>

          <div class="door-frame__threshold">
            <span class="door-frame__marks" />
          </div>
          <component :is="scene.rangoli" v-if="scene.rangoli" class="door-frame__rangoli" />

          <template v-if="scene.flank">
            <component :is="scene.flank" class="door-frame__flank door-frame__flank--left" v-bind="sideProps(scene.flank, 'left')" />
            <component :is="scene.flank" class="door-frame__flank door-frame__flank--right" v-bind="sideProps(scene.flank, 'right')" />
          </template>
        </div>

        <component
          :is="scene.floor"
          v-if="scene.floor"
          class="entrance__diya entrance__diya--left"
          v-bind="sideProps(scene.floor, 'left')"
          data-entrance-diya
        />
        <component
          :is="scene.floor"
          v-if="scene.floor"
          class="entrance__diya entrance__diya--right"
          v-bind="sideProps(scene.floor, 'right')"
          data-entrance-diya
        />
      </div>
    </div>

    <div class="entrance__footer" data-entrance-cta>
      <button
        ref="ctaButton"
        type="button"
        class="entrance__cta"
        :disabled="state !== 'idle'"
        @click.stop="open"
      >
        <span class="entrance__cta-ring" aria-hidden="true" />
        <svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <path
            d="M9 11.5V5.8a1.6 1.6 0 0 1 3.2 0v5.2m0-1.4a1.6 1.6 0 0 1 3.2 0v1.6m0-.6a1.6 1.6 0 0 1 3.1 0v3.7c0 3.3-2.4 6.2-5.8 6.2h-.9c-1.9 0-3.4-.9-4.5-2.4L4.2 14.6a1.6 1.6 0 0 1 2.5-2l2.3 2.4"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        <span>{{ cta }}</span>
      </button>
    </div>

    <div class="entrance__flood" data-entrance-flood aria-hidden="true" />
  </section>
</template>

<style scoped>
.entrance {
  --door-w: min(78vw, calc((100vh - 300px) * 0.55), 380px);
  --frame-post: clamp(12px, 3.6vw, 18px);
  --lintel-h: clamp(26px, 7.5vw, 38px);

  /* Scene colours: the wedding's carved teak by default, replaced per event type below. */
  --entrance-bg: #241008;
  --entrance-light: rgb(255 176 82 / 0.32);
  --entrance-floor: rgb(140 50 10 / 0.35);
  --entrance-sky: linear-gradient(180deg, #3a1609 0%, #2a0f07 55%, #1c0904 100%);
  --entrance-pattern: rgb(255 210 140 / 0.025);
  --frame-bg:
    repeating-linear-gradient(180deg, rgb(0 0 0 / 0.12) 0 2px, transparent 2px 9px),
    linear-gradient(90deg, #3b1d0d, #6a3a1b 20%, #4d2711 50%, #6a3a1b 80%, #3b1d0d);
  --frame-glow: rgb(255 160 60 / 0.16);
  --lintel-bg:
    radial-gradient(circle at 50% 50%, rgb(212 175 95 / 0.55) 0 2px, transparent 2.5px) 0 50% / 18px 100% repeat-x,
    linear-gradient(180deg, #7a4322, #4e2812 60%, #3a1c0b);
  --medallion-centre: #8b1e2f;
  --mark-color: #b3121f;
  --doorway-bg: #2b1206;
  --threshold-bg: linear-gradient(180deg, #f6c531, #e0a10c 70%, #b27a06);
  --threshold-marks: radial-gradient(circle, #b3121f 0 3px, transparent 3.5px) 50% 50% / 24px 100% repeat-x;
  --flood: radial-gradient(circle at 50% 50%, #fffdf3 0%, #fff4d6 35%, #f6dc9a 60%, #e7bd66 85%, #d4a24a 100%);

  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: max(1.25rem, env(safe-area-inset-top)) 1rem max(1.25rem, env(safe-area-inset-bottom));
  overflow: hidden;
  color: var(--color-gold-100);
  background-color: var(--entrance-bg);
  cursor: pointer;
  overscroll-behavior: none;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
}

@supports (height: 100svh) {
  .entrance {
    --door-w: min(78vw, calc((100svh - 300px) * 0.55), 380px);
  }
}

/* A new home's turmeric-painted frame, banana plants and kalash. */
.entrance--housewarming {
  --door-w: min(62vw, calc((100vh - 300px) * 0.48), 340px);
  --scene-floor: calc(var(--door-w) * 0.095 + 6px);
  --entrance-bg: #1d1a08;
  --entrance-light: rgb(255 200 96 / 0.32);
  --entrance-floor: rgb(70 100 20 / 0.35);
  --entrance-sky: linear-gradient(180deg, #302a0e 0%, #221d08 55%, #151204 100%);
  --entrance-pattern: rgb(255 230 140 / 0.025);
  --frame-bg:
    radial-gradient(circle at calc(var(--frame-post) / 2) 50%, #b3121f 0 2.6px, transparent 3px) 0 0 / 100% 30px repeat-y,
    radial-gradient(circle at calc(100% - var(--frame-post) / 2) 50%, #b3121f 0 2.6px, transparent 3px) 0 0 / 100% 30px repeat-y,
    linear-gradient(90deg, #c08408, #f2b705 25%, #e0a10c 50%, #f2b705 75%, #c08408);
  --frame-glow: rgb(255 190 70 / 0.18);
  --lintel-bg: linear-gradient(180deg, #f6c531, #e0a10c 65%, #b27a06);
  --mark-color: #b3121f;
  --doorway-bg: #2a1a06;
}

/* Temple gates: carved stone, a gopuram above and brass bells. */
.entrance--temple {
  --door-w: min(64vw, calc((100vh - 300px) * 0.45), 320px);
  --entrance-bg: #1e0d04;
  --entrance-light: rgb(255 150 60 / 0.3);
  --entrance-floor: rgb(160 60 10 / 0.35);
  --entrance-sky: linear-gradient(180deg, #2c1306 0%, #1f0d04 55%, #140802 100%);
  --frame-bg:
    repeating-linear-gradient(180deg, rgb(0 0 0 / 0.14) 0 2px, transparent 2px 14px),
    linear-gradient(90deg, #4a4038, #8a7a68 22%, #6b5d50 50%, #8a7a68 78%, #4a4038);
  --frame-glow: rgb(255 140 50 / 0.18);
  --lintel-bg:
    repeating-linear-gradient(90deg, rgb(0 0 0 / 0.16) 0 2px, transparent 2px 22px),
    linear-gradient(180deg, #9a8a76, #6b5d50 60%, #4a4038);
  --mark-color: #f3cf6b;
  --doorway-bg: #1c0b03;
  --threshold-bg: linear-gradient(180deg, #9a8a76, #5c5046);
}

/* A birthday party: a gift-wrapped door, bunting, balloons and presents. */
.entrance--birthday {
  --door-w: min(60vw, calc((100vh - 300px) * 0.54), 350px);
  --entrance-bg: #1a0f2e;
  --entrance-light: rgb(255 150 205 / 0.28);
  --entrance-floor: rgb(90 60 170 / 0.4);
  --entrance-sky:
    radial-gradient(circle at 18% 22%, rgb(255 255 255 / 0.55) 0 1px, transparent 1.6px) 0 0 / 70px 70px,
    radial-gradient(circle at 62% 48%, rgb(255 220 120 / 0.5) 0 1px, transparent 1.6px) 0 0 / 90px 90px,
    linear-gradient(180deg, #2a1748 0%, #1d0f36 55%, #120824 100%);
  --entrance-pattern: rgb(255 200 240 / 0.02);
  --frame-bg:
    repeating-linear-gradient(180deg, #ff8fb3 0 10px, #fff 10px 20px, #7fd3d6 20px 30px, #fff 30px 40px);
  --frame-glow: rgb(255 150 210 / 0.2);
  --lintel-bg:
    radial-gradient(circle at 50% 50%, rgb(255 255 255 / 0.7) 0 1.6px, transparent 2px) 0 50% / 16px 100% repeat-x,
    linear-gradient(180deg, #ff7aa6, #e64980 60%, #c2255c);
  --medallion-centre: #8f6ee8;
  --doorway-bg: #22103a;
  --threshold-bg: repeating-linear-gradient(135deg, #ff5d8f 0 8px, #fff 8px 16px, #3ec1d3 16px 24px, #fff 24px 32px);
  --threshold-marks: none;
  --flood: radial-gradient(circle at 50% 50%, #fffafc 0%, #ffeaf3 35%, #f6d6ff 65%, #e2c4f5 100%);
}

/* Other occasions: ivory and gold under roses, fairy lights and lanterns. */
.entrance--special {
  --entrance-bg: #0b1324;
  --entrance-light: rgb(255 214 140 / 0.26);
  --entrance-floor: rgb(40 70 140 / 0.4);
  --entrance-sky: linear-gradient(180deg, #16233f 0%, #0e182f 55%, #070d1c 100%);
  --entrance-pattern: rgb(200 220 255 / 0.02);
  --frame-bg: linear-gradient(90deg, #8a6224, #e4c989 22%, #b8893b 50%, #e4c989 78%, #8a6224);
  --frame-glow: rgb(255 214 140 / 0.16);
  --lintel-bg:
    radial-gradient(circle at 50% 50%, rgb(255 250 230 / 0.7) 0 1.6px, transparent 2px) 0 50% / 18px 100% repeat-x,
    linear-gradient(180deg, #e4c989, #b8893b 60%, #8a6224);
  --medallion-centre: #1b3159;
  --doorway-bg: #0d1424;
  --threshold-bg: linear-gradient(180deg, #f4ecdb, #cbbd9e);
  --threshold-marks: none;
}

@supports (height: 100svh) {
  .entrance--housewarming {
    --door-w: min(62vw, calc((100svh - 300px) * 0.48), 340px);
  }

  .entrance--temple {
    --door-w: min(64vw, calc((100svh - 300px) * 0.45), 320px);
  }

  .entrance--birthday {
    --door-w: min(60vw, calc((100svh - 300px) * 0.54), 350px);
  }
}

/* Wider screens draw the lintel and posts at full size, so the gopuram needs a slightly shorter door. */
@media (min-width: 640px) {
  .entrance--temple {
    --door-w: min(64vw, calc((100vh - 300px) * 0.39), 320px);
  }

  @supports (height: 100svh) {
    .entrance--temple {
      --door-w: min(64vw, calc((100svh - 300px) * 0.39), 320px);
    }
  }
}

.entrance.is-opening {
  pointer-events: none;
  cursor: default;
}

/*
 * Idle decorations (swaying leaves, flickering flames, pulsing light) animate SVG children, which
 * forces layout every frame. Freeze them while the doors open so the main animation gets every frame.
 */
.entrance.is-opening :deep(*) {
  animation-play-state: paused !important;
}

/* Lamplight: overhead pool of light, a faint lattice and a soft vignette. */
.entrance__ambient {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    radial-gradient(ellipse 70% 55% at 50% 42%, var(--entrance-light), transparent 70%),
    radial-gradient(ellipse 120% 70% at 50% 110%, var(--entrance-floor), transparent 70%),
    radial-gradient(circle at 50% 50%, transparent 45%, rgb(0 0 0 / 0.6) 100%),
    repeating-linear-gradient(45deg, var(--entrance-pattern) 0 1px, transparent 1px 26px),
    repeating-linear-gradient(-45deg, var(--entrance-pattern) 0 1px, transparent 1px 26px),
    var(--entrance-sky);
  animation: lamp-breathe 6s ease-in-out infinite;
}

@keyframes lamp-breathe {
  0%,
  100% {
    opacity: 0.92;
  }
  50% {
    opacity: 1;
  }
}

.entrance__header {
  position: relative;
  text-align: center;
  max-width: 22rem;
}

.entrance__welcome {
  font-size: 1.15rem;
  color: var(--color-gold-300);
  line-height: 1.6;
}

.entrance__heading {
  margin-top: 0.15rem;
  font-family: var(--font-display);
  font-size: clamp(1.15rem, 5.2vw, 1.75rem);
  font-weight: 600;
  line-height: 1.25;
  letter-spacing: 0.04em;
  background-image: linear-gradient(100deg, #c99a45 0%, #f8e7b0 45%, #d9b66a 70%, #f3dc9b 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  text-shadow: 0 0 24px rgb(255 190 90 / 0.15);
}

.entrance__names {
  margin-top: 0.1rem;
  font-family: var(--font-script);
  font-size: clamp(1.35rem, 6vw, 1.9rem);
  line-height: 1.3;
  color: var(--color-gold-200);
}

/* ---------- Stage ---------- */

.entrance__stage {
  position: relative;
  display: flex;
  flex: 1 1 auto;
  min-height: 0;
  align-items: center;
  justify-content: center;
  will-change: transform;
}

.door-scene {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  /* Room below the threshold for a rangoli; floor items still stand on the threshold. */
  padding-bottom: var(--scene-floor, 0px);
}

.door-scene__crown {
  /* The frame's width (door + both posts) plus overhang; a percentage here would fall back to the SVG's own size. */
  width: calc(var(--door-w) + var(--frame-post) * 5.2);
  max-width: none;
  margin-bottom: -2px;
}

.door-frame {
  position: relative;
  padding: 0 var(--frame-post);
  border-radius: 6px 6px 0 0;
  background: var(--frame-bg);
  box-shadow:
    0 0 0 1px rgb(212 175 95 / 0.35),
    0 0 60px 10px var(--frame-glow),
    0 30px 50px -20px rgb(0 0 0 / 0.8);
}

.door-frame__lintel {
  position: relative;
  z-index: 1;
  height: var(--lintel-h);
  margin: 0 calc(var(--frame-post) * -1.6);
  border-radius: 4px;
  background: var(--lintel-bg);
  box-shadow:
    inset 0 1px 0 rgb(255 220 160 / 0.25),
    inset 0 -2px 0 rgb(212 175 95 / 0.5),
    0 6px 10px -4px rgb(0 0 0 / 0.6);
}

.door-frame__medallion {
  position: absolute;
  top: 50%;
  left: 50%;
  width: calc(var(--lintel-h) * 1.25);
  aspect-ratio: 1;
  border-radius: 50%;
  transform: translate(-50%, -50%);
  background:
    radial-gradient(circle, var(--medallion-centre) 0 18%, transparent 19%),
    repeating-conic-gradient(from 0deg, #e4c989 0 15deg, #b8893b 15deg 30deg);
  box-shadow:
    0 0 0 2px #6b4915,
    0 0 0 4px #d4af5f,
    0 4px 10px rgb(0 0 0 / 0.5);
}

/* "శ్రీ" or "ఓం" written on the lintel. */
.door-frame__mark {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: calc(var(--lintel-h) * 0.62);
  line-height: 1;
  color: var(--mark-color);
  text-shadow: 0 1px 0 rgb(255 255 255 / 0.25);
}

.door-frame__body {
  position: relative;
}

.doorway {
  position: relative;
  width: var(--door-w);
  aspect-ratio: 3 / 5;
  perspective: 1100px;
  perspective-origin: 50% 45%;
  /* Clips the light rays to the doorway; children still render in 3D through the parent's perspective. */
  overflow: hidden;
  background: var(--doorway-bg);
  box-shadow: inset 0 0 0 2px rgb(0 0 0 / 0.55);
}

/* The golden light waiting behind the doors. */
.doorway__glow {
  position: absolute;
  inset: 0;
  opacity: 0.6;
  background:
    radial-gradient(ellipse 60% 45% at 50% 48%, #fffbea 0%, #ffe6a3 30%, #f3b74e 62%, #a8611c 100%);
}

.doorway__rays {
  position: absolute;
  inset: -20%;
  opacity: 0.35;
  /* Own layer: fading it must not re-rasterise the masked conic gradient every frame. */
  will-change: opacity;
  background: repeating-conic-gradient(from 0deg at 50% 50%, rgb(255 250 225 / 0.45) 0 5deg, transparent 5deg 15deg);
  -webkit-mask-image: radial-gradient(circle, #000 0 25%, transparent 65%);
  mask-image: radial-gradient(circle, #000 0 25%, transparent 65%);
}

/* A sliver of light escaping between the closed doors. */
.doorway__seam {
  position: absolute;
  top: 2%;
  bottom: 2%;
  left: 50%;
  width: 2px;
  transform: translateX(-50%);
  background: linear-gradient(180deg, transparent, #fff3c4 15%, #ffd47a 50%, #fff3c4 85%, transparent);
  box-shadow: 0 0 10px 2px rgb(255 200 100 / 0.55);
  animation: seam-glow 3s ease-in-out infinite;
}

/* The gift's ribbon already covers the seam. */
.entrance--birthday .doorway__seam {
  opacity: 0;
  animation: none;
}

@keyframes seam-glow {
  0%,
  100% {
    opacity: 0.7;
  }
  50% {
    opacity: 1;
  }
}

/* Toran, bunting or flowers across the top of the doorway. */
.door-frame__top {
  position: absolute;
  top: -4px;
  left: calc(var(--frame-post) * -1.2);
  width: calc(100% + var(--frame-post) * 2.4);
  z-index: 3;
  filter: drop-shadow(0 4px 3px rgb(0 0 0 / 0.4));
}

/* Garlands, bells or lights down the posts. */
.door-frame__side {
  position: absolute;
  top: 8px;
  bottom: 18%;
  z-index: 2;
}

.door-frame__side--left {
  left: calc(var(--frame-post) * -0.5);
  transform: translateX(-50%);
}

.door-frame__side--right {
  right: calc(var(--frame-post) * -0.5);
  transform: translateX(50%);
}

/*
 * Banana plants or balloons tied to the posts. Each box reaches a tenth of the door's width in past
 * the frame's outer edge, so on a phone the pair still fits inside the screen, and stands in front of
 * the post so the leaves and bows overlap it.
 */
.door-frame__flank {
  position: absolute;
  bottom: 0;
  width: calc(var(--door-w) * 0.3);
  height: 82%;
  z-index: 3;
}

.door-frame__flank--left {
  right: calc(100% - var(--door-w) * 0.1);
}

.door-frame__flank--right {
  left: calc(100% - var(--door-w) * 0.1);
}


/* Gadapa: the threshold, painted with turmeric and dotted with kumkum for most occasions. */
.door-frame__threshold {
  position: relative;
  height: clamp(12px, 3.4vw, 16px);
  margin: 0 calc(var(--frame-post) * -1.4);
  border-radius: 2px;
  background: var(--threshold-bg);
  box-shadow: 0 6px 14px rgb(0 0 0 / 0.55);
}

.door-frame__marks {
  position: absolute;
  inset: 0;
  background: var(--threshold-marks);
}

/* Muggu: a rice-flour pattern drawn on the floor in front of a new home's door (room kept by --scene-floor). */
.door-frame__rangoli {
  position: absolute;
  top: calc(100% + 4px);
  left: 50%;
  width: calc(var(--door-w) * 0.95);
  height: auto;
  transform: translateX(-50%);
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent);
  mask-image: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent);
  opacity: 0.9;
}

/* Diyas, kalash, gifts or lanterns at the bottom corners. */
.entrance__diya {
  position: absolute;
  bottom: calc(var(--scene-floor, 0px) - 2px);
  z-index: 4;
}

.entrance__diya--left {
  left: calc(var(--frame-post) * -1.6);
}

.entrance__diya--right {
  right: calc(var(--frame-post) * -1.6);
}

/* ---------- Call to action ---------- */

.entrance__footer {
  position: relative;
}

.entrance__cta {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  min-height: 3rem;
  padding: 0.8rem 1.5rem;
  border: 1px solid rgb(228 201 137 / 0.7);
  border-radius: 999px;
  background: linear-gradient(180deg, color-mix(in srgb, var(--color-maroon-500) 90%, transparent), color-mix(in srgb, var(--color-maroon-800) 95%, transparent));
  color: var(--color-gold-100);
  font-family: var(--font-display);
  font-size: clamp(0.68rem, 3vw, 0.8rem);
  font-weight: 600;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  box-shadow:
    0 0 0 4px rgb(212 175 95 / 0.15),
    0 12px 26px -10px rgb(0 0 0 / 0.8);
}

.entrance__cta-ring {
  position: absolute;
  inset: -1px;
  border-radius: inherit;
  border: 1px solid rgb(244 220 150 / 0.8);
  animation: cta-pulse 2.2s ease-out infinite;
  pointer-events: none;
}

@keyframes cta-pulse {
  0% {
    transform: scale(1);
    opacity: 0.9;
  }
  100% {
    transform: scale(1.18, 1.5);
    opacity: 0;
  }
}

.entrance__flood {
  position: fixed;
  inset: 0;
  z-index: 10;
  visibility: hidden;
  opacity: 0;
  pointer-events: none;
  background: var(--flood);
}

@media (max-height: 640px) {
  .entrance__names {
    display: none;
  }
}

@media (min-width: 640px) {
  .entrance__header {
    max-width: 36rem;
  }

  .entrance__heading {
    font-size: clamp(1.6rem, 3.2vw, 2.25rem);
  }
}
</style>
