<script setup>
import { computed } from 'vue'
import { useWeddingPreview } from '@/composables/useWedding'
import { useDocumentMeta } from '@/composables/useDocumentMeta'
import WeddingInvitation from '@/components/invitation/WeddingInvitation.vue'
import PreviewBanner from '@/components/invitation/PreviewBanner.vue'
import LoadingScreen from '@/components/ui/LoadingScreen.vue'
import MessageScreen from '@/components/ui/MessageScreen.vue'

/**
 * The client's private review link (/preview/<token>). Shows the invitation exactly as guests will see it,
 * drafts included, with a small notice saying it is a preview.
 */
const props = defineProps({
  token: { type: String, required: true },
})

const { preview, error, isLoading } = useWeddingPreview(() => props.token)
const wedding = computed(() => preview.value?.wedding ?? null)
const isNotFound = computed(() => error.value?.name === 'WeddingNotFoundError')

useDocumentMeta(() => {
  const w = wedding.value
  if (!w) return null
  const title = w.meta?.title || `${w.groom.displayName} weds ${w.bride.displayName} · Wedding Invitation`
  return { title: `Preview · ${title}`, description: w.meta?.description }
})

// Sharing from a preview always shares the public link, never the private one.
const shareUrl = computed(() => (wedding.value ? `${window.location.origin}/${wedding.value.slug}` : ''))

function reload() {
  window.location.reload()
}
</script>

<template>
  <LoadingScreen v-if="isLoading" />

  <MessageScreen
    v-else-if="isNotFound"
    title="This preview link is not active"
    message="It may have been replaced with a newer link. Please ask the team for the latest preview link."
  />

  <MessageScreen
    v-else-if="error || !wedding"
    title="We could not open this preview"
    message="Something went wrong while loading the invitation. Please check your connection and try again."
  >
    <button type="button" class="btn-ceremonial" @click="reload">Try again</button>
  </MessageScreen>

  <template v-else>
    <PreviewBanner :status="preview.status" />
    <WeddingInvitation :key="wedding.slug" :wedding="wedding" :share-url="shareUrl" />
  </template>
</template>
