import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'

// Inicialización de la aplicación principal para el Sistema de Gestión de Librería
const app = createApp(App)

// Registro del estado global (Pinia) y el enrutador de vistas (Vue Router)
app.use(createPinia())
app.use(router)

// Montaje de la aplicación en el DOM
app.mount('#app')