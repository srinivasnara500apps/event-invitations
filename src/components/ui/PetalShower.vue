<script setup>
import { nextTick, onBeforeUnmount, ref, shallowRef } from 'vue'
import { gsap } from '@/utils/gsap'
import { prefersReducedMotion, randomBetween } from '@/utils/motion'

/**
 * A light shower of petals (or confetti) over the whole screen.
 * Call `burst()` through a template ref. Petals are created on demand and removed when they land,
 * so nothing keeps animating (or holds memory) once the shower is over.
 */
const DEFAULT_PALETTE = [
  { color: '#f28c0f', shape: 'marigold' },
  { color: '#f7c21b', shape: 'marigold' },
  { color: '#c0262d', shape: 'rose' },
  { color: '#e0505f', shape: 'rose' },
  { color: '#fffaf0', shape: 'jasmine' },
]

const props = defineProps({
  count: { type: Number, default: 24 },
  /** `[{ color, shape }]`, shape: marigold, rose, jasmine, leaf, confetti or dot. See src/config/eventThemes.js. */
  palette: { type: Array, default: undefined },
})

const SMALL_SHAPES = new Set(['jasmine', 'dot'])

const root = ref(null)
const petals = shallowRef([])
let ctx = null
let burstId = 0

function clear() {
  ctx?.revert()
  ctx = null
  petals.value = []
}

/**
 * @param {{ count?: number, delay?: number, minDuration?: number, maxDuration?: number }} [options]
 */
async function burst({ count = props.count, delay = 0, minDuration = 3.8, maxDuration = 6.5 } = {}) {
  if (prefersReducedMotion()) return
  clear()
  const id = ++burstId

  petals.value = Array.from({ length: count }, (_, i) => {
    const palette = props.palette?.length ? props.palette : DEFAULT_PALETTE
    const { color, shape } = palette[i % palette.length]
    const size = SMALL_SHAPES.has(shape) ? randomBetween(8, 11) : randomBetween(10, 17)
    return { key: `${id}-${i}`, color, shape, size }
  })

  await nextTick()
  if (id !== burstId || !root.value) return

  ctx = gsap.context(() => {
    const width = window.innerWidth
    const height = window.innerHeight
    let lastLanding = 0

    gsap.utils.toArray('[data-petal]', root.value).forEach((el) => {
      const duration = randomBetween(minDuration, maxDuration)
      const start = delay + randomBetween(0, 1.4)
      lastLanding = Math.max(lastLanding, start + duration)

      gsap.set(el, {
        x: randomBetween(0.04, 0.96) * width,
        y: randomBetween(-80, -20),
        rotation: randomBetween(0, 360),
        autoAlpha: 1,
      })
      gsap.to(el, { y: height + 40, duration, delay: start, ease: 'none' })
      gsap.to(el, {
        x: `+=${randomBetween(-90, 90)}`,
        rotation: `+=${randomBetween(-300, 300)}`,
        duration,
        delay: start,
        ease: 'sine.inOut',
      })
      // Flip on the vertical axis so each petal appears to tumble.
      gsap.to(el, {
        scaleX: 0.3,
        duration: randomBetween(0.5, 0.9),
        delay: start,
        repeat: Math.ceil(duration / 0.7),
        yoyo: true,
        ease: 'sine.inOut',
      })
    })

    gsap.delayedCall(lastLanding + 0.2, () => {
      if (id === burstId) clear()
    })
  }, root.value)
}

onBeforeUnmount(clear)

defineExpose({ burst, clear })
</script>

<template>
  <div ref="root" class="petal-shower" aria-hidden="true">
    <span
      v-for="petal in petals"
      :key="petal.key"
      data-petal
      class="petal"
      :class="`petal--${petal.shape}`"
      :style="{ '--petal-size': `${petal.size}px`, '--petal-color': petal.color }"
    />
  </div>
</template>

<style scoped>
.petal-shower {
  position: fixed;
  inset: 0;
  z-index: 70;
  overflow: hidden;
  pointer-events: none;
}

.petal {
  position: absolute;
  top: 0;
  left: 0;
  width: var(--petal-size);
  height: calc(var(--petal-size) * 1.3);
  visibility: hidden;
  will-change: transform;
  background: radial-gradient(circle at 35% 30%, rgb(255 255 255 / 0.45), transparent 55%), var(--petal-color);
  box-shadow: inset -1px -2px 3px rgb(0 0 0 / 0.18);
}

.petal--marigold {
  border-radius: 60% 60% 45% 45% / 75% 75% 30% 30%;
}

.petal--rose {
  border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
}

.petal--jasmine {
  height: calc(var(--petal-size) * 1.6);
  border-radius: 50% 50% 50% 50% / 80% 80% 20% 20%;
}

/* Mango or tulasi leaf: pointed at both ends. */
.petal--leaf {
  width: calc(var(--petal-size) * 0.7);
  height: calc(var(--petal-size) * 1.6);
  border-radius: 100% 0;
}

/* Paper confetti. */
.petal--confetti {
  width: calc(var(--petal-size) * 0.55);
  height: var(--petal-size);
  border-radius: 1px;
  box-shadow: none;
}

.petal--dot {
  height: var(--petal-size);
  border-radius: 50%;
  box-shadow: none;
}
</style>
