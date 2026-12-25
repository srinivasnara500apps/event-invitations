import { toValue, watch } from 'vue'

// Reference count so overlapping overlays (entrance, lightbox) cannot unlock each other.
let lockCount = 0
let saved = null

function lock() {
  if (lockCount++ > 0) return
  const html = document.documentElement
  const body = document.body
  const scrollbarWidth = window.innerWidth - html.clientWidth
  saved = {
    htmlOverflow: html.style.overflow,
    bodyOverflow: body.style.overflow,
    bodyPaddingRight: body.style.paddingRight,
  }
  html.style.overflow = 'hidden'
  body.style.overflow = 'hidden'
  if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`
}

function unlock() {
  if (lockCount === 0 || --lockCount > 0) return
  const html = document.documentElement
  const body = document.body
  html.style.overflow = saved?.htmlOverflow ?? ''
  body.style.overflow = saved?.bodyOverflow ?? ''
  body.style.paddingRight = saved?.bodyPaddingRight ?? ''
  saved = null
}

/** Locks page scrolling while `activeSource` is true; always released when the owner unmounts. */
export function useScrollLock(activeSource) {
  watch(
    () => Boolean(toValue(activeSource)),
    (active, _previous, onCleanup) => {
      if (!active || typeof document === 'undefined') return
      lock()
      onCleanup(unlock)
    },
    { immediate: true },
  )
}
