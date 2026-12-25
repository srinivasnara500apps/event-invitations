import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

// Register plugins exactly once; every module imports GSAP from here.
gsap.registerPlugin(ScrollTrigger)

// Mobile address bars resize the viewport while scrolling; avoid recalculating every trigger on that.
ScrollTrigger.config({ ignoreMobileResize: true })

if (import.meta.env.DEV && typeof window !== 'undefined') {
  // Development-only handle for inspecting live animations and triggers from the console or tests.
  window.__invitationDebug = { gsap, ScrollTrigger }
}

export { gsap, ScrollTrigger }
