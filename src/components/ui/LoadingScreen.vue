<script setup>
defineProps({
  label: { type: String, default: 'Preparing your invitation' },
})
</script>

<template>
  <div class="loading-screen" role="status" aria-live="polite">
    <span class="loading-screen__ring" aria-hidden="true" />
    <p class="loading-screen__label">{{ label }}</p>
  </div>
</template>

<style scoped>
.loading-screen {
  position: fixed;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1.25rem;
  background: radial-gradient(circle at 50% 40%, #5a2a12 0%, #2a0f08 70%);
}

.loading-screen__ring {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  border: 2px solid rgb(228 201 137 / 0.25);
  border-top-color: #e4c989;
  animation: spin 1.1s linear infinite;
}

.loading-screen__label {
  font-family: var(--font-display);
  font-size: 0.7rem;
  letter-spacing: 0.3em;
  text-transform: uppercase;
  color: rgb(241 227 188 / 0.8);
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
