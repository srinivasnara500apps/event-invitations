import { createRouter, createWebHistory } from 'vue-router'
import { appConfig } from '@/config/app.config'

const routes = [
  {
    path: '/',
    redirect: { name: 'invitation', params: { slug: appConfig.defaultWeddingSlug } },
  },
  {
    // Staff-only admin panel. Loaded on demand, so guests never download any of it.
    path: '/admin',
    component: () => import('@/admin/AdminApp.vue'),
    meta: { admin: true },
    children: [
      { path: '', name: 'admin-weddings', component: () => import('@/admin/views/WeddingListView.vue') },
      { path: 'login', name: 'admin-login', component: () => import('@/admin/views/LoginView.vue') },
      { path: 'weddings/new', name: 'admin-wedding-new', component: () => import('@/admin/views/WeddingCreateView.vue') },
      {
        path: 'weddings/:id([a-f0-9-]{24,36})',
        name: 'admin-wedding-edit',
        component: () => import('@/admin/views/WeddingEditView.vue'),
        props: true,
      },
      { path: ':pathMatch(.*)*', redirect: { name: 'admin-weddings' } },
    ],
  },
  {
    // The client's private review link, shared before the invitation is published.
    path: '/preview/:token([A-Za-z0-9_-]+)',
    name: 'preview',
    component: () => import('@/views/PreviewView.vue'),
    props: true,
  },
  {
    // Short, shareable links such as /sai-krishna-weds-sri-lakshmi work well inside WhatsApp messages.
    path: '/:slug([a-z0-9-]+)',
    name: 'invitation',
    component: () => import('@/views/InvitationView.vue'),
    props: true,
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/NotFoundView.vue'),
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (to.meta.admin) {
      if (savedPosition) return savedPosition
      // Filtering the wedding list only changes the query: keep the page where it is.
      if (to.path === from.path) return false
    }
    return { top: 0 }
  },
})

router.beforeEach(async (to) => {
  if (!to.matched.some((route) => route.meta.admin)) return true
  const { guardAdminRoute } = await import('@/admin/guard')
  return guardAdminRoute(to)
})

export default router
