<template>
  <div class="login-container">
    <div class="login-wrapper">
      <!-- Panel izquierdo con imagen desde src/assets -->
      <div class="login-visual">
        <img :src="loginImage" alt="Librería" class="visual-image" />
        <div class="visual-overlay"></div>

        <div class="visual-content">
          <span class="visual-badge">Sistema POS &amp; Gestión</span>
          <h2>Librería</h2>
          <p>
            Control de ventas, caja y administración comercial en un entorno ágil y seguro.
          </p>
        </div>
      </div>

      <!-- Formulario de acceso -->
      <div class="login-card">
        <div class="login-header">
          <span class="brand-tag">Panel corporativo</span>
          <h1>Iniciar sesión</h1>
          <p>Selecciona tu rol e ingresa tus credenciales</p>
        </div>

        <div v-if="auth.error" class="alert alert-error">
          {{ auth.error }}
        </div>

        <form @submit.prevent="handleLogin">
          <div class="form-group">
            <label>Rol</label>
            <select v-model="role" required>
              <option value="admin">Administrador</option>
              <option value="cajero">Cajero</option>
            </select>
          </div>

          <div class="form-group">
            <label>Correo electrónico</label>
            <input
              type="text"
              v-model="email"
              required
              autocomplete="off"
              placeholder="admin@libreria.com"
            />
          </div>

          <div class="form-group">
            <label>Contraseña</label>
            <input
              type="password"
              v-model="password"
              required
              placeholder="••••••••"
              autocomplete="current-password"
            />
          </div>

          <button type="submit" class="btn btn-primary btn-block" :disabled="auth.loading">
            {{ auth.loading ? 'Iniciando sesión...' : 'Ingresar' }}
          </button>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import loginImage from '../assets/libreria.jpg'

const router = useRouter()
const auth = useAuthStore()

// ⚠️ Cambiado a vacío para que no sobrescriba tu inyección SQL
const role = ref('admin')
const email = ref('')
const password = ref('')

async function handleLogin() {
  const success = await auth.login(email.value, password.value, role.value)
  if (success) {
    if (auth.isCajero) {
      router.push('/ventas')
    } else {
      router.push('/')
    }
  }
}
</script>

<style scoped>
.login-container {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  background: linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 100%);
  padding: 24px;
}

.login-wrapper {
  display: grid;
  grid-template-columns: 1.05fr 1fr;
  width: 100%;
  max-width: 900px;
  min-height: 550px;
  background: #ffffff;
  border-radius: 14px;
  overflow: hidden;
  border: 1px solid #cbd5e1;
  box-shadow: 0 20px 45px rgba(15, 23, 42, 0.12);
}

/* Panel izquierdo con imagen */
.login-visual {
  position: relative;
  background: #0f172a;
  color: #f8fafc;
  padding: 40px 36px;
  display: flex;
  align-items: flex-end;
  overflow: hidden;
}

.visual-image {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  filter: saturate(0.65) contrast(1.05);
}

.visual-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    rgba(15, 23, 42, 0.28) 0%,
    rgba(15, 23, 42, 0.86) 100%
  );
  z-index: 1;
}

.visual-content {
  position: relative;
  z-index: 2;
}

.visual-badge {
  display: inline-block;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #e2e8f0;
  background: rgba(15, 23, 42, 0.65);
  backdrop-filter: blur(6px);
  border: 1px solid rgba(226, 232, 240, 0.24);
  padding: 6px 12px;
  border-radius: 6px;
  margin-bottom: 14px;
}

.visual-content h2 {
  font-size: 30px;
  font-weight: 700;
  letter-spacing: -0.02em;
  margin-bottom: 10px;
  color: #ffffff;
}

.visual-content p {
  font-size: 14px;
  line-height: 1.6;
  color: #cbd5e1;
  max-width: 320px;
}

/* Panel derecho del formulario */
.login-card {
  background: #ffffff;
  padding: 42px 38px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.brand-tag {
  display: inline-block;
  font-size: 11.5px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #475569;
  margin-bottom: 8px;
}

.login-header {
  margin-bottom: 24px;
}

.login-header h1 {
  font-size: 24px;
  color: #0f172a;
  font-weight: 700;
  letter-spacing: -0.02em;
  margin-bottom: 6px;
}

.login-header p {
  color: #64748b;
  font-size: 14px;
}

.alert {
  padding: 12px 14px;
  border-radius: 8px;
  font-size: 13.5px;
  margin-bottom: 18px;
}

.alert-error {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
}

.form-group {
  margin-bottom: 16px;
}

.form-group label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: #334155;
  margin-bottom: 6px;
}

.form-group input,
.form-group select {
  width: 100%;
  padding: 11px 14px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 14px;
  outline: none;
  transition: border-color 0.18s, box-shadow 0.18s;
  color: #0f172a;
  background: #f8fafc;
}

.form-group input:focus,
.form-group select:focus {
  background: #ffffff;
  border-color: #1e293b;
  box-shadow: 0 0 0 3px rgba(30, 41, 59, 0.12);
}

.btn {
  width: 100%;
  padding: 12px 20px;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.18s, transform 0.15s, box-shadow 0.18s;
  margin-top: 6px;
}

.btn-primary {
  background: #0f172a;
  color: #ffffff;
  box-shadow: 0 6px 16px rgba(15, 23, 42, 0.18);
}

.btn-primary:hover:not(:disabled) {
  background: #1e293b;
  transform: translateY(-1px);
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

@media (max-width: 768px) {
  .login-wrapper {
    grid-template-columns: 1fr;
    max-width: 430px;
    min-height: auto;
  }

  .login-visual {
    min-height: 190px;
    padding: 28px 24px;
  }

  .visual-content h2 {
    font-size: 25px;
  }

  .login-card {
    padding: 32px 24px;
  }
}
</style>