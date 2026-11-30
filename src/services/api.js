import axios from 'axios'

// Configuración de la instancia principal de Axios para el sistema de la Librería
const api = axios.create({
  baseURL: '/api',
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

// Interceptor para adjuntar el token de autenticación a cada petición
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Interceptor para manejar errores globales (redirección a login al expirar sesión)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default {
  // --- AUTENTICACIÓN Y USUARIO ---
  login(email, password, role = 'admin') {
    return api.post('/login', { email, password, role })
  },
  logout() {
    return api.post('/logout')
  },
  getUser() {
    return api.get('/user')
  },

  // --- MÓDULOS DEL SISTEMA DE LIBRERÍA ---
  categorias() {
    return { 
      get: (params) => api.get('/categorias', { params }), 
      post: (data) => api.post('/categorias', data), 
      put: (id, data) => api.put(`/categorias/${id}`, data), 
      delete: (id) => api.delete(`/categorias/${id}`) 
    }
  },
  productos() {
    return { 
      get: (params) => api.get('/productos', { params }), 
      post: (data) => api.post('/productos', data), 
      put: (id, data) => api.put(`/productos/${id}`, data), 
      delete: (id) => api.delete(`/productos/${id}`) 
    }
  },
  clientes() {
    return { 
      get: (params) => api.get('/clientes', { params }), 
      post: (data) => api.post('/clientes', data), 
      put: (id, data) => api.put(`/clientes/${id}`, data), 
      delete: (id) => api.delete(`/clientes/${id}`) 
    }
  },
  proveedores() {
    return { 
      get: (params) => api.get('/proveedores', { params }), 
      post: (data) => api.post('/proveedores', data), 
      put: (id, data) => api.put(`/proveedores/${id}`, data), 
      delete: (id) => api.delete(`/proveedores/${id}`) 
    }
  },
  metodosPago() {
    return { 
      get: (params) => api.get('/metodos-pago', { params }), 
      post: (data) => api.post('/metodos-pago', data), 
      put: (id, data) => api.put(`/metodos-pago/${id}`, data) 
    }
  },
  ventas: {
    get(params) { return api.get('/ventas', { params }) },
    registrar(data) { return api.post('/ventas', data) },
    anular(id) { return api.post(`/ventas/${id}/anular`) },
  },
  compras: {
    get(params) { return api.get('/compras', { params }) },
    registrar(data) { return api.post('/compras', data) },
    anular(id) { return api.post(`/compras/${id}/anular`) },
  },
  inventario: {
    bajoStock() { return api.get('/inventario/bajo-stock') },
    resumen() { return api.get('/inventario/resumen') },
  },
}