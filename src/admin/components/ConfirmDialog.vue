<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { pendingConfirm } from '../confirm'

/** Renders the confirmation requested through confirmAction(), as a native modal dialog. */
const dialog = ref(null)
const typed = ref('')
const input = ref(null)

const request = computed(() => pendingConfirm.value)
const canConfirm = computed(() => !request.value?.requireText || typed.value.trim() === request.value.requireText)

watch(request, async (current) => {
  typed.value = ''
  await nextTick()
  const element = dialog.value
  if (!element) return
  if (current && !element.open) {
    element.showModal()
    // Typing is required for dangerous actions; otherwise start on Cancel, the safe choice.
    ;(current.requireText ? input.value : element.querySelector('[data-cancel]'))?.focus()
  } else if (!current && element.open) {
    element.close()
  }
})

function answer(value) {
  if (value && !canConfirm.value) return
  request.value?.resolve(value)
}

function onCancel(event) {
  // Escape key: close through our own state so the waiting promise is resolved.
  event.preventDefault()
  answer(false)
}

function onBackdrop(event) {
  if (event.target === dialog.value) answer(false)
}
</script>

<template>
  <dialog
    ref="dialog"
    class="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl border border-[#e4ded6] bg-white p-0 text-[#1f1a17] shadow-2xl backdrop:bg-black/40"
    aria-labelledby="adm-confirm-title"
    @cancel="onCancel"
    @click="onBackdrop"
  >
    <form v-if="request" class="p-5 sm:p-6" @submit.prevent="answer(true)">
      <h2 id="adm-confirm-title" class="text-[1.1rem] font-bold">{{ request.title }}</h2>
      <p v-if="request.message" class="adm-muted mt-2 text-[0.92rem] whitespace-pre-line">{{ request.message }}</p>
      <div v-if="request.requireText" class="mt-4">
        <label for="adm-confirm-text" class="adm-label">
          Type <span class="adm-mono rounded bg-[#f3f0ec] px-1">{{ request.requireText }}</span> to confirm
        </label>
        <input
          id="adm-confirm-text"
          ref="input"
          v-model="typed"
          class="adm-input"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
        />
      </div>
      <div class="mt-6 flex flex-wrap justify-end gap-2">
        <button type="button" class="adm-btn" data-cancel @click="answer(false)">{{ request.cancelLabel }}</button>
        <button
          type="submit"
          class="adm-btn"
          :class="request.tone === 'danger' ? 'adm-btn--danger-solid' : 'adm-btn--primary'"
          :disabled="!canConfirm"
        >
          {{ request.confirmLabel }}
        </button>
      </div>
    </form>
  </dialog>
</template>
