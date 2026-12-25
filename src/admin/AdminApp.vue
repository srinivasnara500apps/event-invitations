<script setup>
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { onSessionEnded, useAdminSession } from './session'
import { toast } from './toast'
import ConfirmDialog from './components/ConfirmDialog.vue'
import ToastStack from './components/ToastStack.vue'
import './admin.css'

/** Frame of the staff-only admin panel: header, sign-out, notifications and the confirmation dialog. */
const route = useRoute()
const router = useRouter()
const { staff, signOut } = useAdminSession()

const isLoginPage = computed(() => route.name === 'admin-login')

onMounted(() => document.documentElement.classList.add('admin-page'))
onBeforeUnmount(() => document.documentElement.classList.remove('admin-page'))

// The server ended the session (expired, signed out elsewhere, account disabled).
const stopListening = onSessionEnded(async () => {
  if (isLoginPage.value) return
  toast('Your session has ended. Please sign in again.', { tone: 'error', duration: 6000 })
  const failure = await router.replace({ name: 'admin-login', query: { redirect: route.fullPath } })
  // The editor kept the page open because of unsaved changes.
  if (failure) {
    toast('Your changes are still here. Sign in again in a new browser tab, then save this page.', {
      tone: 'error',
      duration: 10000,
    })
  }
})
onBeforeUnmount(stopListening)

async function handleSignOut() {
  try {
    await signOut()
  } catch {
    // The panel forgets the session either way.
  }
  router.replace({ name: 'admin-login' })
}
</script>

<template>
  <div class="adm">
    <a
      href="#adm-main"
      class="sr-only z-[90] rounded-md bg-white px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
    >
      Skip to content
    </a>

    <header v-if="!isLoginPage" class="sticky top-0 z-40 border-b border-[#e4ded6] bg-white">
      <div class="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
        <RouterLink :to="{ name: 'admin-weddings' }" class="flex items-center gap-2 font-bold">
          <span class="grid h-7 w-7 place-items-center rounded-lg bg-[#7a1828] text-[0.8rem] text-[#f1e3bc]" aria-hidden="true">
            శు
          </span>
          <span>Invitations</span>
          <span class="adm-muted hidden text-[0.85rem] font-medium sm:inline">· Admin</span>
        </RouterLink>
        <div class="ml-auto flex items-center gap-3">
          <span v-if="staff" class="hidden text-right text-[0.85rem] leading-tight sm:block">
            <span class="block font-semibold">{{ staff.name }}</span>
            <span class="adm-muted block capitalize">{{ staff.role }}</span>
          </span>
          <button type="button" class="adm-btn adm-btn--small" @click="handleSignOut">Sign out</button>
        </div>
      </div>
    </header>

    <main id="adm-main" tabindex="-1" class="outline-none">
      <RouterView />
    </main>

    <ToastStack />
    <ConfirmDialog />
  </div>
</template>
