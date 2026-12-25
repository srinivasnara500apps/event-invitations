<script setup>
/**
 * One leaf of the entrance doors: hinged at its outer edge, shaded as it swings open.
 * The artwork comes through the slot, drawn as the left leaf on a 150 × 500 viewBox; the right leaf
 * shows the same artwork mirrored, so both leaves stay perfectly symmetrical.
 *
 * EntranceScreen animates `[data-door]`, `[data-door-shade]` and an optional `[data-door-ring]` in the
 * artwork (rattled around 122,267, where every design hangs its knocker or handle).
 */
defineProps({
  side: {
    type: String,
    default: 'left',
    validator: (value) => ['left', 'right'].includes(value),
  },
})
</script>

<template>
  <div class="door-leaf" :class="`door-leaf--${side}`" :data-door="side">
    <div class="door-leaf__art">
      <slot />
    </div>
    <span class="door-leaf__shade" data-door-shade aria-hidden="true" />
  </div>
</template>

<style scoped>
.door-leaf {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 50%;
  will-change: transform;
  backface-visibility: visible;
  transform-style: preserve-3d;
}

.door-leaf--left {
  left: 0;
  transform-origin: 0% 50%;
}

.door-leaf--right {
  right: 0;
  transform-origin: 100% 50%;
}

.door-leaf__art {
  width: 100%;
  height: 100%;
}

.door-leaf__art :deep(svg) {
  display: block;
  width: 100%;
  height: 100%;
}

.door-leaf--right .door-leaf__art {
  transform: scaleX(-1);
}

.door-leaf__shade {
  position: absolute;
  inset: 0;
  opacity: 0;
  /* Own layer: darkening the door must not re-rasterise the artwork beneath it. */
  will-change: opacity;
  pointer-events: none;
  background: linear-gradient(90deg, rgb(20 8 2 / 0.25), rgb(20 8 2 / 0.85));
}

.door-leaf--right .door-leaf__shade {
  background: linear-gradient(270deg, rgb(20 8 2 / 0.25), rgb(20 8 2 / 0.85));
}
</style>
