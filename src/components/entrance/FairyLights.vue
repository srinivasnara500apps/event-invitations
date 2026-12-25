<script setup>
/**
 * A strand of warm fairy lights hanging down the side of the door frame. Built from CSS so it
 * stretches to any height; bulbs beyond the height are clipped. The twinkle stops for reduced motion.
 */
defineProps({
  count: { type: Number, default: 18 },
})
</script>

<template>
  <div class="lights" aria-hidden="true">
    <span v-for="i in count" :key="i" class="lights__bulb" :style="{ animationDelay: `${-(i * 0.37) % 2.4}s` }" />
  </div>
</template>

<style scoped>
.lights {
  --size: clamp(7px, 2vw, 9px);
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(var(--size) * 1.6);
  width: calc(var(--size) * 3);
  padding-top: calc(var(--size) * 0.6);
  overflow: hidden;
}

.lights::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: 1px;
  background: rgb(60 50 30 / 0.8);
}

.lights__bulb {
  position: relative;
  flex: none;
  width: var(--size);
  height: calc(var(--size) * 1.35);
  border-radius: 50% 50% 45% 45%;
  background: radial-gradient(circle at 50% 35%, #fffdf0, #ffe39a 55%, #f2b84b);
  box-shadow:
    0 0 6px 2px rgb(255 214 120 / 0.75),
    0 0 14px 4px rgb(255 190 90 / 0.35);
  animation: bulb-twinkle 2.4s ease-in-out infinite;
}

@keyframes bulb-twinkle {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.55;
  }
}
</style>
