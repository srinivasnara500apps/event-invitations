import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './styles/main.css'

const app = createApp(App)

app.config.errorHandler = (error, instance, info) => {
  // Keep a single choke point for runtime errors; a reporting service can be wired in here later.
  console.error(`[invitation] ${info}:`, error)
}

app.use(router)

// Mount only after the first route resolves so the boot splash stays visible instead of a blank page.
router.isReady().then(() => app.mount('#app'))
