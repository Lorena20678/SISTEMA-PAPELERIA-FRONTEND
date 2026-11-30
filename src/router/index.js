import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/Login.vue'),
    meta: { guest: true, title: 'Iniciar Sesión - Librería' },
  },
  {
    path: '/',
    component: () => import('../views/Dashboard.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'Dashboard',
        component: () => import('../views/Home.vue'),
        meta: { title: 'Dashboard - Librería', roles: ['admin'] },
      },
      {
        path: 'categorias',
        name: 'Categorias',
        component: () => import('../views/Categorias.vue'),
        meta: { title: 'Categorías - Librería', roles: ['admin'] },
      },
      {
        path: 'productos',
        name: 'Productos',
        component: () => import('../views/Productos.vue'),
        meta: { title: 'Productos / Libros - Librería', roles: ['admin'] },
      },
      {
        path: 'clientes',
        name: 'Clientes',
        component: () => import('../views/Clientes.vue'),
        meta: { title: 'Clientes - Librería', roles: ['admin', 'cajero'] },
      },
      {
        path: 'proveedores',
        name: 'Proveedores',
        component: () => import('../views/Proveedores.vue'),
        meta: { title: 'Proveedores - Librería', roles: ['admin'] },
      },
      {
        path: 'ventas',
        name: 'Ventas',
        component: () => import('../views/Ventas.vue'),
        meta: { title: 'Ventas - Librería', roles: ['admin', 'cajero'] },
      },
      {
        path: 'compras',
        name: 'Compras',
        component: () => import('../views/Compras.vue'),
        meta: { title: 'Compras - Librería', roles: ['admin'] },
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/login',
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to, from, next) => {
  const auth = useAuthStore()

  if (to.meta.title) {
    document.title = to.meta.title
  }

  const isAuthenticated = Boolean(auth.token)
  const role = auth.user?.role || auth.user?.rol || null
  const isCajero = role === 'cajero'

  // Si requiere auth y no hay token válido, ir a /login (evitando bucle si ya estamos ahí)
  if (to.meta.requiresAuth && !isAuthenticated) {
    return to.path !== '/login' ? next('/login') : next()
  }

  // Si está autenticado e intenta ir a /login, redirigir según rol
  if (to.meta.guest && isAuthenticated) {
    const target = isCajero ? '/ventas' : '/'
    return to.path !== target ? next(target) : next()
  }

  // Validar roles si la ruta los exige
  const allowedRoles = to.matched
    .map((record) => record.meta?.roles)
    .find((roles) => Array.isArray(roles))

  if (allowedRoles) {
    if (!role || !allowedRoles.includes(role)) {
      const fallback = isCajero ? '/ventas' : '/login'
      if (!isAuthenticated) {
        return to.path !== '/login' ? next('/login') : next()
      }
      return to.path !== fallback ? next(fallback) : next()
    }
  }

  next()
})

export default router