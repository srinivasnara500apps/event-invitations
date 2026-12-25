<script setup>
import { dismissToast, toasts } from '../toast'
</script>

<template>
  <div
    class="pointer-events-none fixed inset-x-0 bottom-0 z-[80] flex flex-col items-center gap-2 p-4 sm:items-end"
    role="status"
    aria-live="polite"
  >
    <TransitionGroup
      enter-from-class="translate-y-2 opacity-0"
      leave-to-class="opacity-0"
      enter-active-class="transition duration-200"
      leave-active-class="transition duration-200"
    >
      <div
        v-for="item in toasts"
        :key="item.id"
        class="pointer-events-auto flex max-w-sm items-start gap-3 rounded-xl px-4 py-3 text-[0.92rem] text-white shadow-lg"
        :class="item.tone === 'error' ? 'bg-[#912018]' : 'bg-[#1f1a17]'"
      >
        <span class="flex-1">{{ item.message }}</span>
        <button
          type="button"
          class="-mr-1 rounded px-1 text-white/70 hover:text-white"
          aria-label="Dismiss"
          @click="dismissToast(item.id)"
        >
          ×
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>
