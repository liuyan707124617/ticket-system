import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  { path: '/', redirect: '/auth' },
  { path: '/auth', component: () => import('../views/AuthPage.vue') },
  { path: '/home', component: () => import('../views/HomePage.vue') },
  { path: '/buy', component: () => import('../views/BuyPage.vue') },
  { path: '/order', component: () => import('../views/OrderPage.vue') },
  { path: '/success', component: () => import('../views/SuccessPage.vue') },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to, _from, next) => {
  const openid = localStorage.getItem('openid')
  if (to.path !== '/auth' && !openid) {
    next('/auth')
  } else {
    next()
  }
})

export default router
