<script setup>
defineProps({
  /** 'lotus' for section headings, 'simple' for compact separators. */
  variant: { type: String, default: 'lotus' },
})
</script>

<template>
  <svg viewBox="0 0 280 28" class="block h-7 w-full max-w-[17.5rem]" aria-hidden="true" focusable="false">
    <g fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round">
      <path d="M10 14h92" opacity=".55" />
      <path d="M178 14h92" opacity=".55" />
      <path d="M44 14c9-6 18-6 27 0s18 6 27 0" opacity=".8" />
      <path d="M182 14c9-6 18-6 27 0s18 6 27 0" opacity=".8" />
      <circle cx="6" cy="14" r="1.8" fill="currentColor" stroke="none" />
      <circle cx="274" cy="14" r="1.8" fill="currentColor" stroke="none" />
      <path d="M111 14l4.5-4.5 4.5 4.5-4.5 4.5z" fill="currentColor" stroke="none" />
      <path d="M160 14l4.5-4.5 4.5 4.5-4.5 4.5z" fill="currentColor" stroke="none" />
      <template v-if="variant === 'lotus'">
        <path d="M140 3c4.5 4.5 4.5 13 0 20-4.5-7-4.5-15.5 0-20z" fill="currentColor" fill-opacity=".22" />
        <path d="M140 23c-6.5-1-12.5-5.2-15-11.5 6.5.2 11.8 4.5 15 11.5z" fill="currentColor" fill-opacity=".12" />
        <path d="M140 23c6.5-1 12.5-5.2 15-11.5-6.5.2-11.8 4.5-15 11.5z" fill="currentColor" fill-opacity=".12" />
        <path d="M128 24.5h24" />
      </template>
      <circle v-else cx="140" cy="14" r="3" fill="currentColor" stroke="none" />
    </g>
  </svg>
</template>
