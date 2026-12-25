<script setup>
/**
 * Corner ornament built around the mango (paisley) motif common to Andhra textiles and temple borders.
 * Place inside a `relative` parent; `position` chooses the corner.
 */
defineProps({
  position: {
    type: String,
    default: 'top-left',
    validator: (value) => ['top-left', 'top-right', 'bottom-left', 'bottom-right'].includes(value),
  },
})
</script>

<template>
  <svg
    viewBox="0 0 64 64"
    class="corner-flourish pointer-events-none absolute h-12 w-12 sm:h-16 sm:w-16"
    :class="`corner-flourish--${position}`"
    aria-hidden="true"
    focusable="false"
  >
    <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.1">
      <path d="M3 61V22C3 11.5 11.5 3 22 3h39" />
      <path d="M9 61V25C9 16.2 16.2 9 25 9h36" opacity=".45" />
      <path
        d="M20.5 33.5c-4.5-5-3.5-12.5 2.5-15.5 6.5-3.2 13.8.8 14.5 7.8.6 6-4.8 10.6-10.2 9.4 4.2-1.2 6-5 4.7-8.2-1.6-3.6-6.4-4.2-8.7-1.3-1.7 2.2-1.5 5.3-2.8 7.8z"
        fill="currentColor"
        fill-opacity=".16"
      />
      <circle cx="27.5" cy="24.8" r="1.6" fill="currentColor" stroke="none" />
      <path d="M38 13c4 .5 7 3 8 6.5" opacity=".7" />
      <path d="M13 38c.5 4 3 7 6.5 8" opacity=".7" />
      <circle cx="50" cy="14.5" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="14.5" cy="50" r="1.3" fill="currentColor" stroke="none" />
    </g>
  </svg>
</template>

<style scoped>
.corner-flourish--top-left {
  top: 0.5rem;
  left: 0.5rem;
}
.corner-flourish--top-right {
  top: 0.5rem;
  right: 0.5rem;
  transform: scaleX(-1);
}
.corner-flourish--bottom-left {
  bottom: 0.5rem;
  left: 0.5rem;
  transform: scaleY(-1);
}
.corner-flourish--bottom-right {
  bottom: 0.5rem;
  right: 0.5rem;
  transform: scale(-1, -1);
}
</style>
