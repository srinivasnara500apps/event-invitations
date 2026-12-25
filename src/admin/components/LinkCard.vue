<script setup>
import { ref } from 'vue'
import { copyText } from '../utils/clipboard'
import { toast } from '../toast'

/** A link with Copy, Open and "Send on WhatsApp" buttons. */
const props = defineProps({
  title: { type: String, required: true },
  url: { type: String, required: true },
  description: { type: String, default: '' },
  /** Message for WhatsApp; the link is added at the end. */
  whatsappText: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  disabledReason: { type: String, default: '' },
})

const field = ref(null)

async function copy() {
  if (await copyText(props.url)) {
    toast('Link copied')
  } else {
    // Last resort: select the link so it can be copied by hand.
    field.value?.focus()
    field.value?.select()
    toast('Press Ctrl+C (or long-press) to copy the selected link', { tone: 'error', duration: 6000 })
  }
}

function whatsappUrl() {
  const text = props.whatsappText ? `${props.whatsappText}\n\n${props.url}` : props.url
  return `https://wa.me/?text=${encodeURIComponent(text)}`
}
</script>

<template>
  <div class="rounded-xl border border-[#e4ded6] bg-[#fcfbf9] p-3 sm:p-4">
    <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <h3 class="font-semibold">{{ title }}</h3>
      <slot name="badge" />
    </div>
    <p v-if="description" class="adm-muted mt-0.5 text-[0.85rem]">{{ description }}</p>
    <input
      ref="field"
      class="adm-input adm-mono mt-2.5 !bg-white !text-[#1f1a17]"
      :value="url"
      readonly
      :aria-label="title"
      @focus="$event.target.select()"
    />
    <div class="mt-2.5 flex flex-wrap gap-2">
      <button type="button" class="adm-btn adm-btn--small" @click="copy">Copy link</button>
      <a
        class="adm-btn adm-btn--small"
        :href="url"
        target="_blank"
        rel="noopener"
        :aria-disabled="disabled || undefined"
        :class="{ 'pointer-events-none opacity-50': disabled }"
        :tabindex="disabled ? -1 : undefined"
      >
        Open
      </a>
      <a
        class="adm-btn adm-btn--small"
        :href="whatsappUrl()"
        target="_blank"
        rel="noopener"
        :aria-disabled="disabled || undefined"
        :class="{ 'pointer-events-none opacity-50': disabled }"
        :tabindex="disabled ? -1 : undefined"
      >
        Send on WhatsApp
      </a>
      <slot name="actions" />
    </div>
    <p v-if="disabled && disabledReason" class="adm-hint">{{ disabledReason }}</p>
  </div>
</template>
