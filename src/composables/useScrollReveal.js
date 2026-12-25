import { onBeforeUnmount, onMounted, toValue } from 'vue'
import { gsap } from '@/utils/gsap'
import { motionQueries } from '@/utils/motion'

const PRESETS = {
  'fade-up': { autoAlpha: 0, y: 32 },
  fade: { autoAlpha: 0 },
  zoom: { autoAlpha: 0, scale: 0.92 },
  'slide-left': { autoAlpha: 0, x: 36 },
  'slide-right': { autoAlpha: 0, x: -36 },
}

/**
 * Gentle scroll-triggered reveals for every `[data-reveal]` element inside `rootRef`.
 *
 *   <h2 data-reveal="fade-up" data-reveal-delay="0.1">
 *
 * Everything is created inside a gsap.matchMedia() scoped to the root, so:
 * - users who prefer reduced motion get no animation (content is simply visible);
 * - all tweens and ScrollTriggers are reverted and killed on unmount (no leaks, no inline styles left behind).
 */
export function useScrollReveal(rootRef, { selector = '[data-reveal]', start = 'top 88%' } = {}) {
  let mm = null

  onMounted(() => {
    const root = toValue(rootRef)
    if (!root) return

    mm = gsap.matchMedia(root)
    mm.add(motionQueries.allow, () => {
      gsap.utils.toArray(selector, root).forEach((el) => {
        const preset = PRESETS[el.dataset.reveal] ?? PRESETS['fade-up']
        gsap.from(el, {
          ...preset,
          duration: 1,
          ease: 'power2.out',
          delay: Number.parseFloat(el.dataset.revealDelay) || 0,
          scrollTrigger: { trigger: el, start, once: true },
        })
      })
    })
  })

  onBeforeUnmount(() => {
    mm?.revert()
    mm = null
  })
}
