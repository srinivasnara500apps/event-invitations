<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAdminSession } from '../session'
import { safeAdminRedirect } from '../guard'
import { useDocumentMeta } from '@/composables/useDocumentMeta'

const route = useRoute()
const router = useRouter()
const { signIn } = useAdminSession()

useDocumentMeta(() => ({ title: 'Sign in · Invitations admin' }))

const email = ref('')
const password = ref('')
const busy = ref(false)
const message = ref('')
const fieldErrors = ref({})

async function submit() {
  if (busy.value) return
  message.value = ''
  fieldErrors.value = {}
  busy.value = true
  try {
    await signIn(email.value.trim(), password.value)
    await router.replace(safeAdminRedirect(route.query.redirect))
  } catch (error) {
    if (error.code === 'VALIDATION_FAILED' && error.fields?.length) {
      fieldErrors.value = Object.fromEntries(error.fields.map((f) => [f.path, f.message]))
    } else {
      message.value = error.message
    }
    password.value = ''
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="grid min-h-svh place-items-center px-4 py-10">
    <div class="w-full max-w-sm">
      <div class="mb-6 text-center">
        <span
          class="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[#7a1828] text-[1.1rem] text-[#f1e3bc]"
          aria-hidden="true"
        >
          శు
        </span>
        <h1 class="text-[1.35rem] font-bold">Invitations admin</h1>
        <p class="adm-muted mt-1 text-[0.9rem]">For the team only. Sign in to manage weddings.</p>
      </div>

      <form class="adm-card space-y-4 p-5 sm:p-6" novalidate @submit.prevent="submit">
        <div v-if="message" class="adm-notice adm-notice--error" role="alert">{{ message }}</div>

        <div>
          <label for="login-email" class="adm-label">Email</label>
          <input
            id="login-email"
            v-model="email"
            class="adm-input"
            type="email"
            autocomplete="username"
            inputmode="email"
            autocapitalize="off"
            spellcheck="false"
            required
            :aria-invalid="fieldErrors.email ? 'true' : undefined"
            :aria-describedby="fieldErrors.email ? 'login-email-error' : undefined"
          />
          <p v-if="fieldErrors.email" id="login-email-error" class="adm-error">{{ fieldErrors.email }}</p>
        </div>

        <div>
          <label for="login-password" class="adm-label">Password</label>
          <input
            id="login-password"
            v-model="password"
            class="adm-input"
            type="password"
            autocomplete="current-password"
            required
            :aria-invalid="fieldErrors.password ? 'true' : undefined"
            :aria-describedby="fieldErrors.password ? 'login-password-error' : undefined"
          />
          <p v-if="fieldErrors.password" id="login-password-error" class="adm-error">{{ fieldErrors.password }}</p>
        </div>

        <button type="submit" class="adm-btn adm-btn--primary w-full" :disabled="busy">
          <span v-if="busy" class="adm-spinner" aria-hidden="true" />
          {{ busy ? 'Signing in…' : 'Sign in' }}
        </button>
      </form>

      <p class="adm-muted mt-4 text-center text-[0.8rem]">
        Accounts are created by an admin with <span class="adm-mono">npm run staff</span>.
      </p>
    </div>
  </div>
</template>
