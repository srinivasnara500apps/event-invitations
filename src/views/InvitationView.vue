<script setup>
import { computed } from 'vue'
import { useWedding } from '@/composables/useWedding'
import { useDocumentMeta } from '@/composables/useDocumentMeta'
import WeddingInvitation from '@/components/invitation/WeddingInvitation.vue'
import LoadingScreen from '@/components/ui/LoadingScreen.vue'
import MessageScreen from '@/components/ui/MessageScreen.vue'
import NotFoundView from './NotFoundView.vue'

const props = defineProps({
  slug: { type: String, required: true },
})

const { wedding, error, isLoading } = useWedding(() => props.slug)
useDocumentMeta(() => wedding.value?.meta)

const isNotFound = computed(() => error.value?.name === 'WeddingNotFoundError')

function reload() {
  window.location.reload()
}
</script>

<template>
  <LoadingScreen v-if="isLoading" />

  <NotFoundView v-else-if="isNotFound" />

  <MessageScreen
    v-else-if="error || !wedding"
    title="We could not open this invitation"
    message="Something went wrong while loading the invitation. Please check your connection and try again."
  >
    <button type="button" class="btn-ceremonial" @click="reload">Try again</button>
  </MessageScreen>

  <!-- Keyed by slug so switching invitations always starts from the closed doors. -->
  <WeddingInvitation v-else :key="wedding.slug" :wedding="wedding" />
</template>
