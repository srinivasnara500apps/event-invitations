<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { gsap } from '@/utils/gsap'
import { prefersReducedMotion } from '@/utils/motion'
import WoodenDoor from './WoodenDoor.vue'
import MangoLeafToran from './MangoLeafToran.vue'
import MarigoldGarland from './MarigoldGarland.vue'
import BrassDiya from './BrassDiya.vue'
import OrnamentDivider from '@/components/ui/OrnamentDivider.vue'

/**
 * Full-screen traditional entrance: carved doors under a mango-leaf thoranam, marigold strings,
 * lit diyas and a turmeric-and-kumkum threshold. One tap opens the doors in 3D and hands over
 * to the invitation.
 *
 * Events:
 *  - `open-start`: emitted synchronously inside the tap, so the parent can start audio (iOS requires a gesture).
 *  - `reveal`: the golden light is at its peak; content behind can begin its own entrance.
 *  - `opened`: the animation has finished and the entrance can be removed.
 */
const props = defineProps({
  welcomeTelugu: { type: String, default: '' },
  heading: { type: String, default: 'A Beautiful Celebration Awaits You' },
  cta: { type: String, default: 'Tap to Open the Invitation' },
  coupleNames: { type: String, default: '' },
})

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
    // A quick rattle of the brass rings, as if someone knocked.
    .to(q('[data-door-ring]'), { rotation: 16, svgOrigin: '122 267', duration: 0.09, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 0)
    .to(q('[data-entrance-header]'), { autoAlpha: 0, y: -24, duration: 0.8, ease: 'power2.in' }, 0.15)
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
    :class="{ 'is-opening': state !== 'idle' }"
    aria-label="Wedding invitation entrance"
    @click="open"
  >
    <div class="entrance__ambient" aria-hidden="true" />

    <header class="entrance__header" data-entrance-header>
      <p v-if="welcomeTelugu" lang="te" class="entrance__welcome" data-entrance-intro>{{ welcomeTelugu }}</p>
      <h1 class="entrance__heading" data-entrance-intro>{{ heading }}</h1>
      <p v-if="coupleNames" class="entrance__names" data-entrance-intro>{{ coupleNames }}</p>
      <OrnamentDivider class="mx-auto mt-1 text-gold-400/80" data-entrance-intro />
    </header>

    <div class="entrance__stage" data-entrance-stage aria-hidden="true">
      <div class="door-frame">
        <div class="door-frame__lintel">
          <span class="door-frame__medallion" />
        </div>

        <div class="door-frame__body">
          <MarigoldGarland class="door-frame__garland door-frame__garland--left" :offset="0" />
          <MarigoldGarland class="door-frame__garland door-frame__garland--right" :offset="1" />

          <div class="doorway">
            <div class="doorway__glow" data-doorway-glow />
            <div class="doorway__rays" data-doorway-rays />
            <WoodenDoor side="left" />
            <WoodenDoor side="right" />
            <span class="doorway__seam" data-door-seam />
          </div>

          <MangoLeafToran class="door-frame__toran" />
        </div>

        <div class="door-frame__threshold">
          <span class="door-frame__kumkum" />
        </div>
      </div>

      <BrassDiya class="entrance__diya entrance__diya--left" data-entrance-diya />
      <BrassDiya class="entrance__diya entrance__diya--right" data-entrance-diya />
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
  background-color: #241008;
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

/* Warm lamplight: overhead pool of light, carved-wall lattice and a soft vignette. */
.entrance__ambient {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    radial-gradient(ellipse 70% 55% at 50% 42%, rgb(255 176 82 / 0.32), transparent 70%),
    radial-gradient(ellipse 120% 70% at 50% 110%, rgb(140 50 10 / 0.35), transparent 70%),
    radial-gradient(circle at 50% 50%, transparent 45%, rgb(0 0 0 / 0.6) 100%),
    repeating-linear-gradient(45deg, rgb(255 210 140 / 0.025) 0 1px, transparent 1px 26px),
    repeating-linear-gradient(-45deg, rgb(255 210 140 / 0.025) 0 1px, transparent 1px 26px),
    linear-gradient(180deg, #3a1609 0%, #2a0f07 55%, #1c0904 100%);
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

.door-frame {
  position: relative;
  padding: 0 var(--frame-post);
  border-radius: 6px 6px 0 0;
  background:
    repeating-linear-gradient(180deg, rgb(0 0 0 / 0.12) 0 2px, transparent 2px 9px),
    linear-gradient(90deg, #3b1d0d, #6a3a1b 20%, #4d2711 50%, #6a3a1b 80%, #3b1d0d);
  box-shadow:
    0 0 0 1px rgb(212 175 95 / 0.35),
    0 0 60px 10px rgb(255 160 60 / 0.16),
    0 30px 50px -20px rgb(0 0 0 / 0.8);
}

.door-frame__lintel {
  position: relative;
  height: var(--lintel-h);
  margin: 0 calc(var(--frame-post) * -1.6);
  border-radius: 4px;
  background:
    radial-gradient(circle at 50% 50%, rgb(212 175 95 / 0.55) 0 2px, transparent 2.5px) 0 50% / 18px 100% repeat-x,
    linear-gradient(180deg, #7a4322, #4e2812 60%, #3a1c0b);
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
    radial-gradient(circle, #8b1e2f 0 18%, transparent 19%),
    repeating-conic-gradient(from 0deg, #e4c989 0 15deg, #b8893b 15deg 30deg);
  box-shadow:
    0 0 0 2px #6b4915,
    0 0 0 4px #d4af5f,
    0 4px 10px rgb(0 0 0 / 0.5);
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
  background: #2b1206;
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

@keyframes seam-glow {
  0%,
  100% {
    opacity: 0.7;
  }
  50% {
    opacity: 1;
  }
}

.door-frame__toran {
  position: absolute;
  top: -4px;
  left: calc(var(--frame-post) * -1.2);
  width: calc(100% + var(--frame-post) * 2.4);
  z-index: 3;
  filter: drop-shadow(0 4px 3px rgb(0 0 0 / 0.4));
}

.door-frame__garland {
  position: absolute;
  top: 8px;
  bottom: 18%;
  z-index: 2;
}

.door-frame__garland--left {
  left: calc(var(--frame-post) * -0.5);
  transform: translateX(-50%);
}

.door-frame__garland--right {
  right: calc(var(--frame-post) * -0.5);
  transform: translateX(50%);
}

/* Gadapa: the threshold painted with turmeric and dotted with kumkum. */
.door-frame__threshold {
  position: relative;
  height: clamp(12px, 3.4vw, 16px);
  margin: 0 calc(var(--frame-post) * -1.4);
  border-radius: 2px;
  background: linear-gradient(180deg, #f6c531, #e0a10c 70%, #b27a06);
  box-shadow: 0 6px 14px rgb(0 0 0 / 0.55);
}

.door-frame__kumkum {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle, #b3121f 0 3px, transparent 3.5px) 50% 50% / 24px 100% repeat-x;
}

.entrance__diya {
  position: absolute;
  bottom: -2px;
  z-index: 4;
}

.entrance__diya--left {
  left: calc(50% - var(--door-w) / 2 - var(--frame-post) * 2.6);
}

.entrance__diya--right {
  right: calc(50% - var(--door-w) / 2 - var(--frame-post) * 2.6);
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
  background: linear-gradient(180deg, rgb(139 30 47 / 0.9), rgb(86 16 25 / 0.95));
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
  background: radial-gradient(circle at 50% 50%, #fffdf3 0%, #fff4d6 35%, #f6dc9a 60%, #e7bd66 85%, #d4a24a 100%);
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
