<template>
  <aside class="sidebar">
    <div class="sidebar-header">
      <span class="sidebar-badge">POS &amp; Gestión</span>
      <span class="sidebar-title">Librería</span>
    </div>

    <nav class="sidebar-nav">
      <router-link v-if="authStore.isAdmin" to="/" class="nav-item" exact-active-class="active">
        <span class="nav-label">Dashboard</span>
      </router-link>
      <router-link v-if="authStore.isAdmin" to="/categorias" class="nav-item" active-class="active">
        <span class="nav-label">Categorías</span>
      </router-link>
      <router-link v-if="authStore.isAdmin" to="/productos" class="nav-item" active-class="active">
        <span class="nav-label">Productos</span>
      </router-link>
      <router-link to="/clientes" class="nav-item" active-class="active">
        <span class="nav-label">Clientes</span>
      </router-link>
      <router-link v-if="authStore.isAdmin" to="/proveedores" class="nav-item" active-class="active">
        <span class="nav-label">Proveedores</span>
      </router-link>
      <div v-if="authStore.isAdmin" class="nav-divider"></div>
      <router-link to="/ventas" class="nav-item" active-class="active">
        <span class="nav-label">Ventas</span>
      </router-link>
      <router-link v-if="authStore.isAdmin" to="/compras" class="nav-item" active-class="active">
        <span class="nav-label">Compras</span>
      </router-link>
    </nav>

    <div class="sidebar-footer">
      <div class="user-info">
        <div class="user-avatar">{{ initials }}</div>
        <div class="user-details">
          <span class="user-name">{{ authStore.userName }}</span>
          <span class="user-role">{{ authStore.isCajero ? 'Cajero' : 'Administrador' }}</span>
        </div>
      </div>
      <button class="logout-btn" @click="handleLogout" title="Cerrar sesión">
        Salir
      </button>
    </div>
  </aside>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const initials = computed(() => {
  const name = authStore.userName
  if (!name) return '?'
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
})

async function handleLogout() {
  await authStore.logout()
  router.push('/login')
}
</script>

<style scoped>
.sidebar {
  width: 260px;
  min-height: 100vh;
  background: #0f172a;
  color: #e2e8f0;
  display: flex;
  flex-direction: column;
  position: fixed;
  left: 0;
  top: 0;
  border-right: 1px solid #1e293b;
  box-shadow: 2px 0 12px rgba(15, 23, 42, 0.12);
}

.sidebar-header {
  padding: 22px 20px;
  border-bottom: 1px solid #1e293b;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.sidebar-badge {
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #94a3b8;
}

.sidebar-title {
  font-size: 20px;
  font-weight: 700;
  color: #f8fafc;
  letter-spacing: -0.01em;
}

.sidebar-nav {
  flex: 1;
  padding: 16px 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.nav-item {
  display: flex;
  align-items: center;
  padding: 11px 16px;
  border-radius: 8px;
  color: #cbd5e1;
  text-decoration: none;
  font-size: 14px;
  font-weight: 500;
  transition: background-color 0.18s, color 0.18s;
}

.nav-item:hover {
  background: #1e293b;
  color: #f8fafc;
}

.nav-item.active {
  background: #1e293b;
  color: #ffffff;
  font-weight: 600;
  border-left: 3px solid #2563eb;
  padding-left: 13px;
}

.nav-divider {
  height: 1px;
  background: #1e293b;
  margin: 10px 12px;
}

.sidebar-footer {
  padding: 14px 16px;
  border-top: 1px solid #1e293b;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  background: #0b1120;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.user-avatar {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  background: #1e293b;
  border: 1px solid #334155;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 700;
  color: #f8fafc;
  flex-shrink: 0;
}

.user-details {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.user-name {
  font-size: 13px;
  font-weight: 600;
  color: #f8fafc;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.user-role {
  font-size: 11px;
  color: #94a3b8;
}

.logout-btn {
  background: transparent;
  border: 1px solid #334155;
  border-radius: 8px;
  padding: 7px 11px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 600;
  color: #cbd5e1;
  transition: background-color 0.18s, border-color 0.18s, color 0.18s;
  flex-shrink: 0;
}

.logout-btn:hover {
  background: #b91c1c;
  border-color: #b91c1c;
  color: #ffffff;
}
</style>