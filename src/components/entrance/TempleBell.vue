<script setup>
import { useId } from 'vue'

/**
 * A brass temple bell (ganta) on a chain, hung beside the temple doors. The chain stretches to the
 * height it is given; the bell swings gently (paused for reduced motion). The swing is on an inner
 * element so the root keeps whatever transform the entrance uses to place it.
 */
defineProps({
  side: { type: String, default: 'left' },
})

const uid = useId()
const brass = `bell-brass-${uid}`
</script>

<template>
  <div class="bell" :class="`bell--${side}`" aria-hidden="true">
    <div class="bell__swing">
      <span class="bell__chain" />
      <svg viewBox="0 0 32 40" class="bell__art" focusable="false">
        <defs>
          <linearGradient :id="brass" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stop-color="#7a5418" />
            <stop offset=".35" stop-color="#f6d98a" />
            <stop offset=".6" stop-color="#d1a243" />
            <stop offset="1" stop-color="#6b4915" />
          </linearGradient>
        </defs>
        <circle cx="16" cy="4" r="3" fill="none" :stroke="`url(#${brass})`" stroke-width="1.8" />
        <path d="M13 7h6l1 3h-8z" :fill="`url(#${brass})`" />
        <path d="M16 9c-7 0-10 6-10 14 0 5-2 8-4 10h28c-2-2-4-5-4-10 0-8-3-14-10-14z" :fill="`url(#${brass})`" stroke="#5c3f10" stroke-width=".7" />
        <path d="M3 33h26" stroke="#5c3f10" stroke-width="1.2" />
        <path d="M8 21c1-5 3-8 6-9" fill="none" stroke="#fff6cf" stroke-opacity=".7" stroke-width="1" />
        <circle cx="16" cy="36" r="3" :fill="`url(#${brass})`" stroke="#5c3f10" stroke-width=".6" />
      </svg>
    </div>
  </div>
</template>

<style scoped>
.bell {
  --size: clamp(22px, 6.4vw, 32px);
  display: flex;
  width: var(--size);
  filter: drop-shadow(0 4px 4px rgb(0 0 0 / 0.45));
}

.bell__swing {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  align-items: center;
  min-height: 0;
  transform-origin: 50% 0;
  animation: bell-swing 3.6s ease-in-out infinite;
}

.bell--right .bell__swing {
  animation-delay: -1.8s;
}

.bell__chain {
  flex: 1 1 auto;
  width: 4px;
  min-height: 0;
  background: repeating-linear-gradient(180deg, #e7c36d 0 5px, #8a6224 5px 6px, transparent 6px 7px, #c99a45 7px 11px, transparent 11px 12px);
}

.bell__art {
  flex: none;
  width: var(--size);
  height: calc(var(--size) * 1.25);
}

@keyframes bell-swing {
  0%,
  100% {
    transform: rotate(-1.5deg);
  }
  50% {
    transform: rotate(1.5deg);
  }
}
</style>
