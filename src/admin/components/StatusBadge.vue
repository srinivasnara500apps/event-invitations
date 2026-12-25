<script setup>
import { statusLabel } from '../status'

defineProps({
  status: { type: String, required: true },
})
</script>

<template>
  <span class="adm-badge" :class="`adm-badge--${status}`">{{ statusLabel(status) }}</span>
</template>
