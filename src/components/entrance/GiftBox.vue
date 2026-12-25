<script setup>
/** A wrapped present with a bow, set beside the birthday doors. `side` picks its colours. */
const props = defineProps({
  side: { type: String, default: 'left' },
})

const colors = props.side === 'right' ? { box: '#3ec1d3', ribbon: '#ffc93c' } : { box: '#ff5d8f', ribbon: '#8f6ee8' }
</script>

<template>
  <div class="gift" aria-hidden="true">
    <svg viewBox="0 0 48 48" class="gift__art" focusable="false">
      <path d="M24 14C16 4 8 8 12 13c2 2 7 2 12 1zM24 14c8-10 16-6 12-1-2 2-7 2-12 1z" :fill="colors.ribbon" stroke="#000" stroke-opacity=".2" stroke-width=".6" />
      <rect x="6" y="20" width="36" height="25" rx="2" :fill="colors.box" />
      <rect x="4" y="14" width="40" height="8" rx="2" :fill="colors.box" stroke="#000" stroke-opacity=".12" />
      <rect x="21" y="14" width="6" height="31" :fill="colors.ribbon" />
      <path d="M6 23h36" stroke="#000" stroke-opacity=".15" />
      <circle cx="12" cy="31" r="1.4" fill="#fff" fill-opacity=".6" />
      <circle cx="35" cy="38" r="1.4" fill="#fff" fill-opacity=".6" />
      <circle cx="14" cy="40" r="1.1" fill="#fff" fill-opacity=".6" />
    </svg>
  </div>
</template>

<style scoped>
.gift {
  width: clamp(34px, 10vw, 48px);
  aspect-ratio: 1;
  filter: drop-shadow(0 4px 4px rgb(0 0 0 / 0.4));
}

.gift__art {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
