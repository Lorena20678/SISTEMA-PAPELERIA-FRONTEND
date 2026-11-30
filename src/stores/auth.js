import { defineStore } from 'pinia'
import api from '../services/api'

function safeJsonParse(key, fallback = null) {
  const raw = localStorage.getItem(key)
  if (!raw || raw === 'undefined' || raw === 'null') {
    return fallback
  }
  try {
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

function safeGetToken() {
  const raw = localStorage.getItem('token')
  if (!raw || raw === 'undefined' || raw === 'null') {
    return null
  }
  return raw
}

/**
 * Store de Pinia para la gestión del estado de autenticación de la Librería
 */
export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: safeJsonParse('user', null),
    token: safeGetToken(),
    loading: false,
    error: null,
  }),

getters: {
    // Comprueba si el usuario está autenticado en la sesión actual
    isAuthenticated: (state) => !!state.token,

    // Retorna el nombre del usuario o su email registrado
    userName: (state) => state.user?.nombre || state.user?.name || state.user?.email || 'Usuario',

    // Rol normalizado en minúsculas ('admin', 'cajero', etc.)
    userRole: (state) => (state.user?.role || state.user?.rol || '').toLowerCase(),

    // Helpers de rol para menú y redirecciones
    isAdmin: (state) => (state.user?.role || state.user?.rol || '').toLowerCase() === 'admin',
    isCajero: (state) => (state.user?.role || state.user?.rol || '').toLowerCase() === 'cajero',
  },

  actions: {
    /**
     * Inicia sesión en el sistema de la librería
     */
    async login(email, password) {
      this.loading = true
      this.error = null
      try {
        const res = await api.login(email, password)
        let data = res.data

        // Si por avisos Deprecated de PHP llega un string con HTML antes del JSON, extrae el objeto JSON
        if (typeof data === 'string') {
          const jsonStart = data.indexOf('{')
          if (jsonStart !== -1) {
            data = JSON.parse(data.slice(jsonStart))
          }
        }

        const token = data?.token || data?.access_token || null
        const user = data?.user || null

        if (!token || !user) {
          this.error = data?.message || 'Respuesta de inicio de sesión inválida'
          return false
        }

        this.token = token
        this.user = user

        localStorage.setItem('token', this.token)
        localStorage.setItem('user', JSON.stringify(this.user))
        return true
      } catch (err) {
        this.error = err.response?.data?.message || 'Error al iniciar sesión'
        return false
      } finally {
        this.loading = false
      }
    },
    /**
     * Cierra la sesión activa en el sistema
     */
    async logout() {
      try {
        await api.logout()
      } catch {
        // En caso de fallar la petición de logout, se limpia de todos modos la sesión local
      } finally {
        this.token = null
        this.user = null
        localStorage.removeItem('token')
        localStorage.removeItem('user')
      }
    },

    /**
     * Obtiene y actualiza los datos del usuario autenticado
     */
    async fetchUser() {
      try {
        const { data } = await api.getUser()
        const user = data?.user || data || null
        if (!user) {
          this.logout()
          return
        }
        this.user = user
        localStorage.setItem('user', JSON.stringify(this.user))
      } catch {
        this.logout()
      }
    },
  },
})