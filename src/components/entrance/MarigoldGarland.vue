<script setup>
import { computed } from 'vue'

/**
 * A hanging string of banthi (marigold) flowers. Built from CSS so it can stretch to any height
 * without distorting the flowers; extra flowers are clipped by the container.
 */
const props = defineProps({
  count: { type: Number, default: 30 },
  /** Offsets the colour pattern so left and right strands are not identical. */
  offset: { type: Number, default: 0 },
})

const flowers = computed(() =>
  Array.from({ length: props.count }, (_, i) => {
    const n = i + props.offset
    if (n % 6 === 5) return 'leaf'
    return n % 2 === 0 ? 'orange' : 'yellow'
  }),
)
</script>

<template>
  <div class="garland" aria-hidden="true">
    <span v-for="(kind, i) in flowers" :key="i" :class="`garland__${kind}`" />
    <span class="garland__tassel" />
  </div>
</template>

<style scoped>
.garland {
  --size: clamp(15px, 4.6vw, 22px);
  display: flex;
  flex-direction: column;
  align-items: center;
  width: var(--size);
  overflow: hidden;
  filter: drop-shadow(0 3px 3px rgb(0 0 0 / 0.35));
}

.garland__orange,
.garland__yellow {
  flex: none;
  width: var(--size);
  height: var(--size);
  margin-top: calc(var(--size) * -0.22);
  border-radius: 50%;
  background:
    radial-gradient(circle, rgb(140 50 0 / 0.55) 0 14%, transparent 16%),
    repeating-conic-gradient(from 8deg, var(--petal-a) 0 12deg, var(--petal-b) 12deg 24deg);
  box-shadow:
    inset 0 -3px 5px rgb(120 40 0 / 0.45),
    inset 0 2px 3px rgb(255 240 190 / 0.5);
}

.garland__orange {
  --petal-a: #f28c0f;
  --petal-b: #f7a326;
}

.garland__yellow {
  --petal-a: #f7c21b;
  --petal-b: #ffd84d;
}

.garland__leaf {
  flex: none;
  width: calc(var(--size) * 0.5);
  height: calc(var(--size) * 0.8);
  margin-top: calc(var(--size) * -0.15);
  border-radius: 0 100% 0 100%;
  background: linear-gradient(135deg, #6f9a3f, #2f5219);
  transform: rotate(45deg);
}

.garland__tassel {
  flex: none;
  width: 2px;
  height: calc(var(--size) * 0.8);
  background: #e8c45a;
}
</style>
