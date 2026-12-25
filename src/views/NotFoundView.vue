<script setup>
import { RouterLink } from 'vue-router'
import MessageScreen from '@/components/ui/MessageScreen.vue'
</script>

<template>
  <MessageScreen
    telugu="క్షమించండి"
    title="Invitation not found"
    message="This link does not match any wedding invitation. Please check the link you received, or ask the family to send it again."
  >
    <RouterLink to="/" class="btn-ceremonial">View sample invitation</RouterLink>
  </MessageScreen>
</template>
